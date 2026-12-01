import nodemailer from "nodemailer";

export type MailMessage = { to: string; subject: string; text: string; html?: string; replyTo?: string };

/**
 * SMTP configuration, either as one URL (SMTP_URL=smtps://user:pass@smtp.host:465)
 * or as separate variables (easier when the password has special characters):
 * SMTP_HOST, SMTP_PORT (465 = TLS, 587 = STARTTLS), SMTP_USER, SMTP_PASS.
 */
function transport() {
  if (process.env.SMTP_URL) return nodemailer.createTransport(process.env.SMTP_URL);
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
    });
  }
  return null;
}

export const mailConfigured = () => !!(process.env.SMTP_URL || (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS));

/** Sends mail via SMTP when configured; otherwise logs (development only). */
export async function sendMail(msg: MailMessage): Promise<void>;
export async function sendMail(to: string, subject: string, text: string): Promise<void>;
export async function sendMail(a: MailMessage | string, subject?: string, text?: string) {
  const m: MailMessage = typeof a === "string" ? { to: a, subject: subject!, text: text! } : a;
  const t = transport();
  if (!t) {
    if (process.env.NODE_ENV !== "production") console.info(`[mail:dev] to=${m.to} subject=${m.subject}\n${m.text}`);
    else console.warn("[mail] SMTP not configured — e-mail not sent:", m.subject);
    return;
  }
  const from = process.env.MAIL_FROM || (process.env.SMTP_USER ? `MM Business Solution <${process.env.SMTP_USER}>` : "no-reply@localhost");
  await t.sendMail({ from, to: m.to, subject: m.subject, text: m.text, html: m.html, replyTo: m.replyTo });
}
