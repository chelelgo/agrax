import net from "net";
import { sendEmail, resetEmailTransport } from "./index.js";

/**
 * A throwaway SMTP server that speaks just enough of the protocol to accept one
 * message. Used to prove the nodemailer transport really transmits, rather than
 * only that the config parses.
 */
function startSmtpSink(): Promise<{
  port: number;
  received: Promise<string>;
  close: () => Promise<void>;
}> {
  let resolveMessage: (raw: string) => void;
  const received = new Promise<string>((resolve) => {
    resolveMessage = resolve;
  });

  const server = net.createServer((socket) => {
    let buffer = "";
    let inData = false;
    let message = "";

    socket.write("220 localhost ESMTP test\r\n");

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");

      // In DATA mode everything up to a lone dot is the message body.
      if (inData) {
        const terminator = buffer.indexOf("\r\n.\r\n");
        if (terminator !== -1) {
          message += buffer.slice(0, terminator);
          buffer = "";
          inData = false;
          socket.write("250 OK queued\r\n");
          resolveMessage(message);
        } else {
          message += buffer;
          buffer = "";
        }
        return;
      }

      let newline: number;
      while ((newline = buffer.indexOf("\r\n")) !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 2);
        const command = line.split(" ")[0].toUpperCase();

        if (command === "EHLO" || command === "HELO") {
          socket.write("250-localhost\r\n250 SIZE 10240000\r\n");
        } else if (command === "MAIL" || command === "RCPT") {
          socket.write("250 OK\r\n");
        } else if (command === "DATA") {
          socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
          inData = true;
          break;
        } else if (command === "QUIT") {
          socket.write("221 Bye\r\n");
          socket.end();
        } else {
          socket.write("250 OK\r\n");
        }
      }
    });

    socket.on("error", () => undefined);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as net.AddressInfo;
      resolve({
        port,
        received,
        close: () =>
          new Promise<void>((done) => {
            server.close(() => done());
          }),
      });
    });
  });
}

describe("SMTP transport", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    resetEmailTransport();
  });

  it("delivers a message to an SMTP server", async () => {
    const sink = await startSmtpSink();

    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(sink.port);
    process.env.SMTP_SECURE = "false";
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASSWORD;
    process.env.EMAIL_FROM = "Agrax <no-reply@agrax.test>";
    resetEmailTransport();

    const result = await sendEmail({
      to: "farmer@example.com",
      subject: "Verify your Agrax email address",
      html: "<p>Hello</p>",
      text: "Hello",
    });

    expect(result.driver).toBe("smtp");
    expect(result.logged).toBe(false);
    expect(result.messageId).toBeTruthy();

    const raw = await sink.received;
    expect(raw).toContain("To: farmer@example.com");
    expect(raw).toContain("no-reply@agrax.test");
    // Subjects may be encoded, so match on a stable fragment.
    expect(raw.replace(/=\r\n/g, "")).toMatch(/Verify your Agrax/i);
    // Both alternatives must be present for deliverability.
    expect(raw).toMatch(/text\/plain/i);
    expect(raw).toMatch(/text\/html/i);

    await sink.close();
  }, 20000);

  it("logs instead of sending when no host is configured", async () => {
    delete process.env.SMTP_HOST;
    resetEmailTransport();

    const result = await sendEmail({
      to: "farmer@example.com",
      subject: "No transport",
      html: "<p>Hi</p>",
      text: "Hi",
    });

    expect(result.driver).toBe("console");
    expect(result.logged).toBe(true);
    expect(result.messageId).toBeUndefined();
  });
});
