/**
 * Email templates.
 *
 * Every template returns subject, HTML and a plain-text alternative. The text
 * part matters: some clients render it instead of HTML, and spam filters treat
 * a missing text part as a signal.
 */

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** Escapes interpolated values so a name can never inject markup. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface LayoutOptions {
  title: string;
  intro: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}

/**
 * Wraps content in a table-based layout. Tables and inline styles are used
 * deliberately: Outlook and several webmail clients strip <style> blocks and
 * handle flex/grid poorly.
 */
function layout({ title, intro, bodyHtml, ctaLabel, ctaUrl, footerNote }: LayoutOptions): string {
  const button =
    ctaLabel && ctaUrl
      ? `
        <tr>
          <td style="padding: 8px 0 24px 0;">
            <a href="${ctaUrl}"
               style="display:inline-block;background:#2d6a4f;color:#ffffff;text-decoration:none;
                      padding:12px 22px;border-radius:8px;font-weight:600;font-size:15px;">
              ${escapeHtml(ctaLabel)}
            </a>
          </td>
        </tr>
        <tr>
          <td style="padding-bottom:24px;color:#6b7280;font-size:13px;line-height:20px;">
            If the button does not work, copy this link into your browser:<br />
            <a href="${ctaUrl}" style="color:#2d6a4f;word-break:break-all;">${ctaUrl}</a>
          </td>
        </tr>`
      : "";

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                 style="max-width:560px;background:#ffffff;border-radius:14px;padding:32px;">
            <tr>
              <td style="padding-bottom:8px;font-size:18px;font-weight:700;color:#2d6a4f;">Agrax</td>
            </tr>
            <tr>
              <td style="padding-bottom:12px;font-size:21px;font-weight:700;color:#111827;">
                ${escapeHtml(title)}
              </td>
            </tr>
            <tr>
              <td style="padding-bottom:20px;color:#374151;font-size:15px;line-height:23px;">
                ${intro}
              </td>
            </tr>
            <tr>
              <td style="padding-bottom:12px;color:#374151;font-size:15px;line-height:23px;">
                ${bodyHtml}
              </td>
            </tr>
            ${button}
            <tr>
              <td style="border-top:1px solid #e5e7eb;padding-top:16px;color:#9ca3af;font-size:12px;line-height:19px;">
                ${footerNote ? `${escapeHtml(footerNote)}<br /><br />` : ""}
                You are receiving this because an Agrax account used this address.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

const EXPIRY_NOTE = "This link expires in 1 hour.";

export function verifyEmailTemplate(params: {
  name?: string | null;
  verifyUrl: string;
}): RenderedEmail {
  const greeting = params.name ? `Hi ${params.name},` : "Hi,";

  return {
    subject: "Verify your Agrax email address",
    html: layout({
      title: "Confirm your email",
      intro: `${escapeHtml(greeting)} thanks for creating an Agrax account.`,
      bodyHtml: "Confirm this address to secure your account and enable password recovery.",
      ctaLabel: "Verify email address",
      ctaUrl: params.verifyUrl,
      footerNote: "If you did not create an Agrax account, you can ignore this email.",
    }),
    text: [
      greeting,
      "",
      "Thanks for creating an Agrax account. Confirm your email address:",
      params.verifyUrl,
      "",
      "If you did not create an Agrax account, you can ignore this email.",
    ].join("\n"),
  };
}

export function passwordResetTemplate(params: {
  name?: string | null;
  resetUrl: string;
}): RenderedEmail {
  const greeting = params.name ? `Hi ${params.name},` : "Hi,";

  return {
    subject: "Reset your Agrax password",
    html: layout({
      title: "Reset your password",
      intro: `${escapeHtml(greeting)} we received a request to reset your Agrax password.`,
      bodyHtml: `Choose a new password using the link below. ${EXPIRY_NOTE}`,
      ctaLabel: "Reset password",
      ctaUrl: params.resetUrl,
      footerNote:
        "If you did not request this, no action is needed — your password has not changed.",
    }),
    text: [
      greeting,
      "",
      `We received a request to reset your Agrax password. ${EXPIRY_NOTE}`,
      params.resetUrl,
      "",
      "If you did not request this, no action is needed — your password has not changed.",
    ].join("\n"),
  };
}

export function organizationInviteTemplate(params: {
  organizationName: string;
  inviterName?: string | null;
  role: string;
  acceptUrl: string;
  expiresInDays: number;
  /** True when the address has no Agrax account yet. */
  isNewUser: boolean;
}): RenderedEmail {
  const inviter = params.inviterName ? `${params.inviterName} has` : "You have been";
  const org = escapeHtml(params.organizationName);
  const roleLabel = params.role.replace(/_/g, " ");

  const action = params.isNewUser
    ? "Create your account to join the farm."
    : "Sign in to accept and start working in this farm.";

  return {
    subject: `You have been invited to ${params.organizationName} on Agrax`,
    html: layout({
      title: `Join ${params.organizationName}`,
      intro: `${escapeHtml(inviter)} invited you to join <strong>${org}</strong> on Agrax as <strong>${escapeHtml(roleLabel)}</strong>.`,
      bodyHtml: `${escapeHtml(action)} This invitation expires in ${params.expiresInDays} days.`,
      ctaLabel: params.isNewUser ? "Create account and join" : "Accept invitation",
      ctaUrl: params.acceptUrl,
      footerNote: "If you were not expecting this invitation, you can ignore this email.",
    }),
    text: [
      `${inviter} invited you to join ${params.organizationName} on Agrax as ${roleLabel}.`,
      "",
      action,
      params.acceptUrl,
      "",
      `This invitation expires in ${params.expiresInDays} days.`,
      "If you were not expecting this invitation, you can ignore this email.",
    ].join("\n"),
  };
}
