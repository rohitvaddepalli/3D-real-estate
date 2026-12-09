import nodemailer from "nodemailer";
import { getApiEnv } from "./env";
import type { BookingInput } from "./schemas/enquiry";

export interface MailMessage {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}

export interface MailerService {
  isConfigured(): boolean;
  sendMail(message: MailMessage): Promise<void>;
}

const SMTP_TIMEOUT_MS = 10_000;

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildSalesBookingEmail(booking: BookingInput, submittedAtIso: string) {
  const unitSuffix = booking.unitId ? ` — ${booking.unitId}` : "";
  const subject = `Viewing Request: Aurevia Residences${unitSuffix} (${booking.name})`;

  const text = [
    `New Private Viewing Request — Aurevia Residences${unitSuffix}`,
    "",
    `Name: ${booking.name}`,
    `Email: ${booking.email}`,
    `Phone: ${booking.phone}`,
    `Preferred Date: ${booking.preferredDate}`,
    booking.unitId ? `Unit ID: ${booking.unitId}` : null,
    `Submitted At: ${submittedAtIso}`,
    "",
    "Message:",
    booking.message || "(No message provided)",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const html = `
    <div style="font-family: Georgia, serif; max-width: 580px; margin: 0 auto; background: #0E1116; color: #F4EFE6; border: 1px solid #2A313D; padding: 28px;">
      <p style="font-family: system-ui, sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #C8A96A; margin: 0 0 8px;">
        Aurevia Residences · Live above the ordinary
      </p>
      <h1 style="font-size: 24px; font-weight: 400; margin: 0 0 20px;">
        Private Viewing Request${escapeHtml(unitSuffix)}
      </h1>
      <table style="width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 14px; border-top: 1px solid #2A313D; border-bottom: 1px solid #2A313D;">
        <tr><td style="padding: 8px 0; color: #A8A294; width: 140px;">Name</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(booking.name)}</td></tr>
        <tr><td style="padding: 8px 0; color: #A8A294;">Email</td><td style="padding: 8px 0;">${escapeHtml(booking.email)}</td></tr>
        <tr><td style="padding: 8px 0; color: #A8A294;">Phone</td><td style="padding: 8px 0;">${escapeHtml(booking.phone)}</td></tr>
        <tr><td style="padding: 8px 0; color: #A8A294;">Preferred Date</td><td style="padding: 8px 0;">${escapeHtml(booking.preferredDate)}</td></tr>
        ${booking.unitId ? `<tr><td style="padding: 8px 0; color: #A8A294;">Unit ID</td><td style="padding: 8px 0;">${escapeHtml(booking.unitId)}</td></tr>` : ""}
        <tr><td style="padding: 8px 0; color: #A8A294;">Submitted At</td><td style="padding: 8px 0;">${escapeHtml(submittedAtIso)}</td></tr>
      </table>
      <div style="margin-top: 18px; font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0 0 6px; color: #A8A294; font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em;">Message</p>
        <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(booking.message || "(No message provided)")}</p>
      </div>
    </div>
  `;

  return { subject, text, html };
}

export function buildVisitorConfirmationEmail(booking: BookingInput) {
  const unitInfo = booking.unitId ? ` for Residence ${booking.unitId}` : "";
  const subject = `Viewing request received — Aurevia Residences`;

  const text = [
    `Dear ${booking.name},`,
    "",
    `Thank you for your interest in Aurevia Residences.`,
    `We have received your private viewing request${unitInfo} for ${booking.preferredDate}.`,
    "Our team will follow up shortly to confirm your appointment.",
    "",
    "Aurevia Residences",
    "Illustrative project. Images and plans are fictional.",
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; background: #0E1116; color: #F4EFE6; border: 1px solid #2A313D; padding: 28px;">
      <p style="font-family: system-ui, sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #C8A96A; margin: 0 0 8px;">
        Aurevia Residences
      </p>
      <h2 style="font-size: 22px; font-weight: 400; margin: 0 0 14px;">We received your viewing request</h2>
      <p style="font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.65; color: #F4EFE6; margin: 0 0 12px;">
        Dear ${escapeHtml(booking.name)},
      </p>
      <p style="font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.65; color: #A8A294; margin: 0 0 16px;">
        Thank you for reaching out regarding Aurevia Residences${escapeHtml(unitInfo)}. Your preferred date (${escapeHtml(booking.preferredDate)}) has been shared with our residence team, who will contact you to confirm availability.
      </p>
      <p style="font-family: system-ui, sans-serif; font-size: 12px; color: #A8A294; border-top: 1px solid #2A313D; padding-top: 12px;">
        Illustrative project. Images and plans are fictional.
      </p>
    </div>
  `;

  return { subject, text, html };
}

export function createSmtpMailerFromEnv(): MailerService {
  return {
    isConfigured() {
      const env = getApiEnv();
      return Boolean(env.smtpUser && env.smtpPass && env.mailTo);
    },

    async sendMail(message: MailMessage): Promise<void> {
      const env = getApiEnv();
      if (!env.smtpUser || !env.smtpPass) {
        throw new Error("SMTP credentials are not configured.");
      }

      const transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: { user: env.smtpUser, pass: env.smtpPass },
        connectionTimeout: SMTP_TIMEOUT_MS,
        greetingTimeout: SMTP_TIMEOUT_MS,
        socketTimeout: SMTP_TIMEOUT_MS,
      });

      const sendPromise = transporter.sendMail({
        from: `"Aurevia Residences" <${env.smtpUser}>`,
        to: message.to,
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("SMTP request timed out.")), SMTP_TIMEOUT_MS);
      });

      await Promise.race([sendPromise, timeoutPromise]);
    },
  };
}
