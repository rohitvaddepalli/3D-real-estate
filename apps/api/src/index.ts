import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { getApiEnv } from "./env";
import {
  buildSalesBookingEmail,
  buildVisitorConfirmationEmail,
  createSmtpMailerFromEnv,
  type MailerService,
} from "./mail";
import { IpRateLimiter } from "./middleware/rateLimit";
import { validateBookingPayload } from "./schemas/enquiry";

const MAX_BODY_BYTES = 16 * 1024;

export interface CreateAppOptions {
  mailer?: MailerService;
  rateLimiter?: IpRateLimiter;
  allowedOrigins?: string[];
  mailTo?: string;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "local";
}

export function createApp(options: CreateAppOptions = {}) {
  const env = getApiEnv();
  const mailer = options.mailer ?? createSmtpMailerFromEnv();
  const rateLimiter =
    options.rateLimiter ??
    new IpRateLimiter({
      windowMs: 10 * 60 * 1000,
      maxRequests: 5,
    });
  const allowedOrigins = options.allowedOrigins ?? env.allowedOrigins;

  return new Elysia()
    .use(
      cors({
        origin: allowedOrigins,
        methods: ["GET", "POST", "OPTIONS"],
        allowedHeaders: ["Content-Type"],
      })
    )
    .get("/health", () => ({ ok: true }))
    .post("/api/bookings", async ({ request, body, set }) => {
      const requestId = crypto.randomUUID();
      const contentType = request.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        set.status = 422;
        return { ok: false, message: "Content-Type must be application/json." };
      }

      const contentLengthHeader = request.headers.get("content-length");
      if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
        set.status = 422;
        return { ok: false, message: "Request payload is too large." };
      }

      const clientIp = getClientIp(request);
      const rateCheck = rateLimiter.check(clientIp);
      if (!rateCheck.allowed) {
        set.status = 429;
        set.headers["Retry-After"] = String(rateCheck.retryAfterSeconds);
        console.warn(JSON.stringify({ event: "rate_limited", requestId }));
        return {
          ok: false,
          message: "Too many requests. Please wait a few minutes before trying again.",
        };
      }

      const validation = validateBookingPayload(body);
      if ("issues" in validation) {
        set.status = 422;
        if (validation.isHoneypot) {
          console.warn(JSON.stringify({ event: "honeypot_rejected", requestId }));
          return { ok: false, message: "Unable to process your request." };
        }
        return {
          ok: false,
          message: "Please check the highlighted fields and try again.",
          errors: validation.issues,
        };
      }

      const mailTo = options.mailTo ?? getApiEnv().mailTo;
      if (!mailer.isConfigured() || !mailTo) {
        console.error(JSON.stringify({ event: "smtp_not_configured", requestId }));
        set.status = 502;
        return {
          ok: false,
          message: "Unable to send your request right now. Please try again later.",
        };
      }

      const submittedAtIso = new Date().toISOString();
      const salesEmail = buildSalesBookingEmail(validation.data, submittedAtIso);

      try {
        await mailer.sendMail({
          to: mailTo,
          replyTo: validation.data.email,
          subject: salesEmail.subject,
          text: salesEmail.text,
          html: salesEmail.html,
        });
      } catch (err) {
        console.error(
          JSON.stringify({
            event: "smtp_send_failed",
            requestId,
            errorName: err instanceof Error ? err.name : "UnknownError",
            errorCode: (err as { code?: string })?.code ?? null,
            errorMessage: err instanceof Error ? err.message : null,
          })
        );
        set.status = 502;
        return {
          ok: false,
          message: "We could not send your request right now. Please try again shortly.",
        };
      }

      try {
        const confirmation = buildVisitorConfirmationEmail(validation.data);
        await mailer.sendMail({
          to: validation.data.email,
          subject: confirmation.subject,
          text: confirmation.text,
          html: confirmation.html,
        });
      } catch (err) {
        console.warn(
          JSON.stringify({
            event: "visitor_confirmation_failed",
            requestId,
            errorName: err instanceof Error ? err.name : "UnknownError",
          })
        );
      }

      console.info(
        JSON.stringify({
          event: "booking_sent",
          requestId,
          unitId: validation.data.unitId ?? null,
        })
      );

      set.status = 200;
      return { ok: true };
    });
}

const app = createApp();
export default app;
