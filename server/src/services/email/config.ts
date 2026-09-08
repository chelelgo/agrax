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

/**
 * Trims whitespace and strips one layer of surrounding quotes.
 *
 * Dashboards such as Render store raw values, so a value copied from a .env
 * file keeps its quotes and the host becomes `"smtp.gmail.com"` — which fails
 * DNS lookup with a confusing error.
 */
function clean(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim().replace(/^(['"])([\s\S]*)\1$/, "$2").trim();
  return trimmed === "" ? undefined : trimmed;
}

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return value === "true" || value === "1" || value === "yes";
}

/** Pulls the bare address out of `Name <addr@host>`, or returns the input. */
export function addressOf(from: string): string {
  const match = from.match(/<([^>]+)>/);
  return (match ? match[1] : from).trim().toLowerCase();
}

/**
 * Providers that authenticate a mailbox rather than a domain (Gmail, Outlook,
 * Yahoo) refuse to send as an arbitrary address — they rewrite the From to the
 * account, or reject outright.
 */
const MAILBOX_BOUND_HOSTS = ["gmail.com", "googlemail.com", "outlook.com", "office365.com", "yahoo.com"];

export function isMailboxBound(host: string): boolean {
  const h = host.toLowerCase();
  return MAILBOX_BOUND_HOSTS.some((suffix) => h.endsWith(suffix));
}

export function loadEmailConfig(env: NodeJS.ProcessEnv = process.env): EmailConfig {
  const appUrl = (clean(env.FRONTEND_URL) || "http://localhost:5173").replace(/\/+$/, "");
  const replyTo = clean(env.EMAIL_REPLY_TO);

  const host = clean(env.SMTP_HOST);
  if (!host) {
    const from = clean(env.EMAIL_FROM) || "Agrax <no-reply@agrax.local>";
    return { driver: "console", from, replyTo, appUrl };
  }

  const user = clean(env.SMTP_USER);

  // Without a domain of your own, the sender must be the authenticated
  // mailbox. Defaulting to SMTP_USER means a Gmail/app-password setup works
  // without also having to set EMAIL_FROM.
  const from = clean(env.EMAIL_FROM) || (user ? `Agrax <${user}>` : "Agrax <no-reply@agrax.local>");

  const port = Number(clean(env.SMTP_PORT) ?? 587);

  return {
    driver: "smtp",
    from,
    replyTo,
    appUrl,
    smtp: {
      host,
      port: Number.isFinite(port) ? port : 587,
      secure: bool(clean(env.SMTP_SECURE), port === 465),
      user,
      password: clean(env.SMTP_PASSWORD),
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
