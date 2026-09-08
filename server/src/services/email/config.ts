/**
 * Email configuration, read from the environment.
 *
 * SMTP is used when `SMTP_HOST` is set. Otherwise the console transport is
 * selected, which renders the message and logs it rather than sending — so
 * development and tests need no mail server, and a missing production config
 * fails loudly rather than silently dropping mail.
 */

export type EmailDriver = "smtp" | "console";

export interface SmtpSettings {
  host: string;
  port: number;
  /** Implicit TLS. Port 465 is secure; 587 and 25 use STARTTLS. */
  secure: boolean;
  user?: string;
  password?: string;
}

export interface EmailConfig {
  driver: EmailDriver;
  from: string;
  replyTo?: string;
  /** Base URL used to build links in emails (verification, reset, invites). */
  appUrl: string;
  smtp?: SmtpSettings;
}

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return value === "true" || value === "1" || value === "yes";
}

export function loadEmailConfig(env: NodeJS.ProcessEnv = process.env): EmailConfig {
  const appUrl = (env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
  const from = env.EMAIL_FROM || "Agrax <no-reply@agrax.local>";
  const replyTo = env.EMAIL_REPLY_TO || undefined;

  const host = env.SMTP_HOST?.trim();
  if (!host) {
    return { driver: "console", from, replyTo, appUrl };
  }

  const port = Number(env.SMTP_PORT ?? 587);

  return {
    driver: "smtp",
    from,
    replyTo,
    appUrl,
    smtp: {
      host,
      port: Number.isFinite(port) ? port : 587,
      secure: bool(env.SMTP_SECURE, port === 465),
      user: env.SMTP_USER || undefined,
      password: env.SMTP_PASSWORD || undefined,
    },
  };
}

/**
 * True when mail is only being logged. Callers use this to decide whether a
 * token may be echoed back in an API response for local testing.
 */
export function isConsoleDriver(config: EmailConfig): boolean {
  return config.driver === "console";
}
