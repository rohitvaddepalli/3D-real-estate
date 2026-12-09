export function getApiEnv() {
  const smtpHost = process.env.SMTP_HOST ?? "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT ?? 465);
  const smtpSecure = (process.env.SMTP_SECURE ?? "true") === "true";
  const smtpUser = (process.env.SMTP_USER ?? "").trim();
  const smtpPass = (process.env.SMTP_PASS ?? process.env.SMTP_APP_PASSWORD ?? "").replace(/\s+/g, "");
  const mailTo = (process.env.MAIL_TO ?? process.env.SALES_INBOX ?? smtpUser).trim();
  const allowedOrigins = (
    process.env.ALLOWED_ORIGIN ??
    process.env.FRONTEND_ORIGIN ??
    "http://localhost:3000"
  )
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    mailTo,
    allowedOrigins,
  };
}
