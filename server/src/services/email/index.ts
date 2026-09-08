import nodemailer, { type Transporter } from "nodemailer";
import { logger } from "../../middleware/logger.js";
import { addEmailJob } from "../../middleware/queue.js";
import {
  loadEmailConfig,
  isConsoleDriver,
  addressOf,
  isMailboxBound,
  type EmailConfig,
} from "./config.js";
import {
  verifyEmailTemplate,
  passwordResetTemplate,
  organizationInviteTemplate,
  type RenderedEmail,
} from "./templates.js";

export * from "./config.js";
export * from "./templates.js";

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendResult {
  driver: EmailConfig["driver"];
  messageId?: string;
  /** True when the message was logged rather than transmitted. */
  logged: boolean;
}

let cachedConfig: EmailConfig | null = null;
let cachedTransport: Transporter | null = null;

export function getEmailConfig(): EmailConfig {
  if (!cachedConfig) {
    cachedConfig = loadEmailConfig();
    warnOnUnsendableFrom(cachedConfig);
  }
  return cachedConfig;
}

/**
 * Gmail and friends authenticate a mailbox, not a domain. Sending as any other
 * address gets silently rewritten to the account — mail appears to work while
 * the From is not what was configured. Say so once, loudly.
 */
function warnOnUnsendableFrom(config: EmailConfig): void {
  if (config.driver !== "smtp" || !config.smtp?.user) return;
  if (!isMailboxBound(config.smtp.host)) return;

  const from = addressOf(config.from);
  const user = config.smtp.user.toLowerCase();

  if (from !== user) {
    logger.warn(
      `EMAIL_FROM (${from}) is not the authenticated mailbox (${user}). ` +
        `${config.smtp.host} will rewrite the sender to the account address. ` +
        `Set EMAIL_FROM to that address, or use a provider with a verified domain.`,
    );
  }
}

/** Drops the cached config and transport. Used by tests that change env. */
export function resetEmailTransport(): void {
  cachedConfig = null;
  cachedTransport?.close?.();
  cachedTransport = null;
}

function getTransport(config: EmailConfig): Transporter | null {
  if (config.driver !== "smtp" || !config.smtp) return null;

  if (!cachedTransport) {
    const { host, port, secure, user, password } = config.smtp;
    cachedTransport = nodemailer.createTransport({
      host,
      port,
      secure,
      // Many providers reject a connection without auth; omit it entirely for
      // local relays such as Mailpit that accept anonymous mail.
      ...(user ? { auth: { user, pass: password } } : {}),
    });
  }

  return cachedTransport;
}

/**
 * Sends one message immediately.
 *
 * Prefer `queueEmail` in request handlers — it hands off to BullMQ so an
 * unreachable mail server cannot slow down or fail an API response.
 */
export async function sendEmail(email: OutgoingEmail): Promise<SendResult> {
  const config = getEmailConfig();
  const transport = getTransport(config);

  if (!transport) {
    // Console driver: log enough to follow the flow locally without a mail
    // server, including the body so links can be clicked from the terminal.
    logger.info("Email (not sent — console driver)", {
      to: email.to,
      subject: email.subject,
      text: email.text,
    });
    return { driver: "console", logged: true };
  }

  const info = await transport.sendMail({
    from: config.from,
    replyTo: config.replyTo,
    to: email.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
  });

  logger.info("Email sent", { to: email.to, subject: email.subject, messageId: info.messageId });
  return { driver: "smtp", messageId: info.messageId, logged: false };
}

/**
 * Enqueues a message on the `emails` queue.
 *
 * Failures are logged rather than thrown: an outbound email must never turn a
 * successful registration into a 500. BullMQ retries the send itself.
 */
export async function queueEmail(email: OutgoingEmail): Promise<void> {
  try {
    await addEmailJob({
      type: "send-email",
      payload: email as unknown as Record<string, unknown>,
    });
  } catch (error) {
    logger.error("Could not queue email", {
      to: email.to,
      subject: email.subject,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// ===== Link builders =====
// Paths are built here so the routes never hard-code frontend URLs.

export function verificationUrl(token: string): string {
  return `${getEmailConfig().appUrl}/verify-email?token=${encodeURIComponent(token)}`;
}

export function passwordResetUrl(token: string): string {
  return `${getEmailConfig().appUrl}/reset-password?token=${encodeURIComponent(token)}`;
}

export function invitationUrl(token: string): string {
  return `${getEmailConfig().appUrl}/invitations/${encodeURIComponent(token)}`;
}

// ===== Composed senders =====

export async function queueVerificationEmail(params: {
  to: string;
  name?: string | null;
  token: string;
}): Promise<void> {
  const rendered = verifyEmailTemplate({
    name: params.name,
    verifyUrl: verificationUrl(params.token),
  });
  await queueEmail({ to: params.to, ...rendered });
}

export async function queuePasswordResetEmail(params: {
  to: string;
  name?: string | null;
  token: string;
}): Promise<void> {
  const rendered = passwordResetTemplate({
    name: params.name,
    resetUrl: passwordResetUrl(params.token),
  });
  await queueEmail({ to: params.to, ...rendered });
}

export async function queueInvitationEmail(params: {
  to: string;
  organizationName: string;
  inviterName?: string | null;
  role: string;
  token: string;
  expiresInDays: number;
  isNewUser: boolean;
}): Promise<void> {
  const rendered = organizationInviteTemplate({
    organizationName: params.organizationName,
    inviterName: params.inviterName,
    role: params.role,
    acceptUrl: invitationUrl(params.token),
    expiresInDays: params.expiresInDays,
    isNewUser: params.isNewUser,
  });
  await queueEmail({ to: params.to, ...rendered });
}

export type { RenderedEmail };
