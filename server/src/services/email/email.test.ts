import { loadEmailConfig, isConsoleDriver, addressOf, isMailboxBound } from "./config.js";
import {
  verifyEmailTemplate,
  passwordResetTemplate,
  organizationInviteTemplate,
} from "./templates.js";

describe("loadEmailConfig", () => {
  it("falls back to the console driver when SMTP_HOST is unset", () => {
    const config = loadEmailConfig({ FRONTEND_URL: "https://app.agrax.test" });

    expect(config.driver).toBe("console");
    expect(isConsoleDriver(config)).toBe(true);
    expect(config.smtp).toBeUndefined();
  });

  it("treats an empty or whitespace SMTP_HOST as unset", () => {
    expect(loadEmailConfig({ SMTP_HOST: "" }).driver).toBe("console");
    expect(loadEmailConfig({ SMTP_HOST: "   " }).driver).toBe("console");
  });

  it("selects SMTP once a host is configured", () => {
    const config = loadEmailConfig({
      SMTP_HOST: "smtp.mailgun.org",
      SMTP_PORT: "587",
      SMTP_USER: "postmaster",
      SMTP_PASSWORD: "secret",
    });

    expect(config.driver).toBe("smtp");
    expect(config.smtp).toMatchObject({
      host: "smtp.mailgun.org",
      port: 587,
      secure: false,
      user: "postmaster",
      password: "secret",
    });
  });

  it("infers implicit TLS on port 465", () => {
    expect(loadEmailConfig({ SMTP_HOST: "h", SMTP_PORT: "465" }).smtp?.secure).toBe(true);
    expect(loadEmailConfig({ SMTP_HOST: "h", SMTP_PORT: "587" }).smtp?.secure).toBe(false);
  });

  it("lets SMTP_SECURE override the port inference", () => {
    expect(loadEmailConfig({ SMTP_HOST: "h", SMTP_PORT: "587", SMTP_SECURE: "true" }).smtp?.secure)
      .toBe(true);
    expect(loadEmailConfig({ SMTP_HOST: "h", SMTP_PORT: "465", SMTP_SECURE: "false" }).smtp?.secure)
      .toBe(false);
  });

  it("omits credentials when none are given, for anonymous local relays", () => {
    const config = loadEmailConfig({ SMTP_HOST: "localhost", SMTP_PORT: "1025" });
    expect(config.smtp?.user).toBeUndefined();
    expect(config.smtp?.password).toBeUndefined();
  });

  it("falls back to a sane port when SMTP_PORT is not a number", () => {
    expect(loadEmailConfig({ SMTP_HOST: "h", SMTP_PORT: "not-a-port" }).smtp?.port).toBe(587);
  });

  it("strips trailing slashes from the app URL so links are not doubled", () => {
    expect(loadEmailConfig({ FRONTEND_URL: "https://app.agrax.test///" }).appUrl).toBe(
      "https://app.agrax.test",
    );
  });
});

describe("values pasted from a .env file into a dashboard", () => {
  // Render and similar store raw values, so copied quotes end up in the value.
  const quoted = {
    SMTP_HOST: '"smtp.gmail.com"',
    SMTP_PORT: '"587"',
    SMTP_USER: '"me@gmail.com"',
    SMTP_PASSWORD: '"abcd efgh ijkl mnop"',
  };

  it("strips surrounding double quotes", () => {
    const config = loadEmailConfig(quoted);
    expect(config.smtp).toMatchObject({
      host: "smtp.gmail.com",
      port: 587,
      user: "me@gmail.com",
      password: "abcd efgh ijkl mnop",
    });
  });

  it("strips single quotes too", () => {
    expect(loadEmailConfig({ SMTP_HOST: "'smtp.gmail.com'" }).smtp?.host).toBe("smtp.gmail.com");
  });

  it("keeps a quoted sender well formed", () => {
    expect(loadEmailConfig(quoted).from).toBe("Agrax <me@gmail.com>");
    expect(
      loadEmailConfig({ ...quoted, EMAIL_FROM: '"Agrax <me@gmail.com>"' }).from,
    ).toBe("Agrax <me@gmail.com>");
  });

  it("does not strip quotes that are part of the value", () => {
    // Only a matching surrounding pair is removed.
    expect(loadEmailConfig({ SMTP_HOST: 'smtp."odd".com' }).smtp?.host).toBe('smtp."odd".com');
  });

  it("treats a quoted empty string as unset", () => {
    expect(loadEmailConfig({ SMTP_HOST: '""' }).driver).toBe("console");
  });

  it("trims stray whitespace", () => {
    expect(loadEmailConfig({ SMTP_HOST: "  smtp.gmail.com  " }).smtp?.host).toBe("smtp.gmail.com");
  });
});

describe("Gmail / app-password setup", () => {
  const gmail = {
    SMTP_HOST: "smtp.gmail.com",
    SMTP_PORT: "587",
    SMTP_USER: "farmer@gmail.com",
    SMTP_PASSWORD: "abcd efgh ijkl mnop",
  };

  it("uses STARTTLS on 587 with the app password as credentials", () => {
    const config = loadEmailConfig(gmail);

    expect(config.driver).toBe("smtp");
    expect(config.smtp).toMatchObject({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      user: "farmer@gmail.com",
      password: "abcd efgh ijkl mnop",
    });
  });

  it("defaults the sender to the authenticated mailbox", () => {
    // Gmail only sends as the account, so EMAIL_FROM must not need setting.
    expect(loadEmailConfig(gmail).from).toBe("Agrax <farmer@gmail.com>");
  });

  it("still honours an explicit EMAIL_FROM", () => {
    const config = loadEmailConfig({ ...gmail, EMAIL_FROM: "Custom <other@example.com>" });
    expect(config.from).toBe("Custom <other@example.com>");
  });

  it("keeps the placeholder sender when there is no SMTP user", () => {
    const config = loadEmailConfig({ SMTP_HOST: "localhost", SMTP_PORT: "1025" });
    expect(config.from).toBe("Agrax <no-reply@agrax.local>");
  });

  it("supports implicit TLS on 465", () => {
    expect(loadEmailConfig({ ...gmail, SMTP_PORT: "465" }).smtp?.secure).toBe(true);
  });

  it("recognises providers that only send as the authenticated mailbox", () => {
    expect(isMailboxBound("smtp.gmail.com")).toBe(true);
    expect(isMailboxBound("smtp-mail.outlook.com")).toBe(true);
    expect(isMailboxBound("smtp.mailgun.org")).toBe(false);
    expect(isMailboxBound("smtp.resend.com")).toBe(false);
  });

  it("extracts the bare address from a display-name sender", () => {
    expect(addressOf("Agrax <farmer@gmail.com>")).toBe("farmer@gmail.com");
    expect(addressOf("farmer@gmail.com")).toBe("farmer@gmail.com");
    expect(addressOf("Agrax <Farmer@Gmail.com>")).toBe("farmer@gmail.com");
  });
});

describe("templates", () => {
  it("includes the verification link in both parts", () => {
    const url = "https://app.agrax.test/verify-email?token=abc123";
    const email = verifyEmailTemplate({ name: "Jane", verifyUrl: url });

    expect(email.subject).toMatch(/verify/i);
    expect(email.html).toContain(url);
    expect(email.text).toContain(url);
    expect(email.text).toContain("Jane");
  });

  it("works without a name", () => {
    const email = verifyEmailTemplate({ name: null, verifyUrl: "https://x.test/v" });
    expect(email.text.startsWith("Hi,")).toBe(true);
  });

  it("escapes HTML in interpolated values", () => {
    const email = verifyEmailTemplate({
      name: '<script>alert("x")</script>',
      verifyUrl: "https://x.test/v",
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });

  it("states the expiry on a password reset", () => {
    const email = passwordResetTemplate({ name: "Jane", resetUrl: "https://x.test/r" });
    expect(email.subject).toMatch(/reset/i);
    expect(email.text).toMatch(/expires in 1 hour/i);
    expect(email.html).toContain("https://x.test/r");
  });

  it("adapts the invite call to action for a new user", () => {
    const forNew = organizationInviteTemplate({
      organizationName: "Greenfields",
      inviterName: "Jane",
      role: "worker",
      acceptUrl: "https://x.test/i/tok",
      expiresInDays: 7,
      isNewUser: true,
    });
    expect(forNew.html).toContain("Create account and join");
    expect(forNew.text).toContain("Create your account");

    const forExisting = organizationInviteTemplate({
      organizationName: "Greenfields",
      inviterName: "Jane",
      role: "worker",
      acceptUrl: "https://x.test/i/tok",
      expiresInDays: 7,
      isNewUser: false,
    });
    expect(forExisting.html).toContain("Accept invitation");
    expect(forExisting.text).toContain("Sign in to accept");
  });

  it("names the organization and role in the invite", () => {
    const email = organizationInviteTemplate({
      organizationName: "Greenfields Farm",
      inviterName: "Jane Farmer",
      role: "farm_manager",
      acceptUrl: "https://x.test/i/tok",
      expiresInDays: 7,
      isNewUser: false,
    });

    expect(email.subject).toContain("Greenfields Farm");
    // Underscores are humanised for display.
    expect(email.text).toContain("farm manager");
    expect(email.text).toContain("Jane Farmer");
  });

  it("always produces a non-empty plain-text alternative", () => {
    const emails = [
      verifyEmailTemplate({ name: "A", verifyUrl: "https://x.test/v" }),
      passwordResetTemplate({ name: "A", resetUrl: "https://x.test/r" }),
      organizationInviteTemplate({
        organizationName: "Org",
        inviterName: "A",
        role: "worker",
        acceptUrl: "https://x.test/i",
        expiresInDays: 7,
        isNewUser: true,
      }),
    ];

    for (const email of emails) {
      expect(email.text.trim().length).toBeGreaterThan(0);
      expect(email.html).toContain("<!doctype html>");
    }
  });
});
