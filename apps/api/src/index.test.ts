import { describe, expect, it } from "bun:test";
import { createApp } from "./index";
import { buildSalesBookingEmail, escapeHtml, type MailMessage, type MailerService } from "./mail";
import { IpRateLimiter } from "./middleware/rateLimit";
import {
  getTodayIstDateString,
  isValidIstDateTodayOrLater,
  stripHeaderBreaks,
  validateBookingPayload,
} from "./schemas/enquiry";

function futureDateString(daysAhead = 5): string {
  const d = new Date(Date.now() + daysAhead * 86400_000);
  return d.toISOString().slice(0, 10);
}

describe("booking schema, IST date validation & escaping", () => {
  it("strips header line breaks and escapes HTML", () => {
    expect(stripHeaderBreaks("Elena\r\nBcc: evil@example.com")).toBe("Elena Bcc: evil@example.com");
    expect(escapeHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"
    );
  });

  it("validates preferredDate against IST today", () => {

    const utcEvening = new Date("2026-12-08T20:00:00Z");
    expect(getTodayIstDateString(utcEvening)).toBe("2026-12-09");
    expect(isValidIstDateTodayOrLater("2026-12-08", utcEvening)).toBe(false);
    expect(isValidIstDateTodayOrLater("2026-12-09", utcEvening)).toBe(true);
  });

  it("validates a booking payload with optional message", () => {
    const res = validateBookingPayload({
      name: "Ananya Rao",
      email: "ananya@example.com",
      phone: "+91 98490 12345",
      preferredDate: futureDateString(2),
      message: "",
      unitId: "A-1001",
      company: "",
    });
    expect(res.ok).toBe(true);
  });

  it("escapes untrusted text in sales email HTML", () => {
    const email = buildSalesBookingEmail(
      {
        name: "<b>Test</b>",
        email: "test@example.com",
        phone: "9849012345",
        preferredDate: futureDateString(2),
        message: `<img src=x onerror=alert(1)>`,
        unitId: "A-1001",
      },
      "2026-12-08T12:00:00.000Z"
    );
    expect(email.html).not.toContain("<img src=x");
    expect(email.html).toContain("&lt;b&gt;Test&lt;/b&gt;");
  });
});

describe("aurevia-api endpoints", () => {
  it("GET /health returns 200 { ok: true }", async () => {
    const app = createApp();
    const res = await app.handle(new Request("http://localhost/health"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("POST /api/bookings sends sales + confirmation emails and returns 200 { ok: true }", async () => {
    const sent: MailMessage[] = [];
    const fakeMailer: MailerService = {
      isConfigured: () => true,
      async sendMail(msg) {
        sent.push(msg);
      },
    };

    const app = createApp({
      mailer: fakeMailer,
      mailTo: "sales@aurevia.example",
      rateLimiter: new IpRateLimiter({ windowMs: 600_000, maxRequests: 5 }),
    });

    const res = await app.handle(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Rohan Sharma",
          email: "rohan@example.com",
          phone: "+91 98490 12345",
          preferredDate: futureDateString(4),
          message: "Looking forward to viewing A-1001.",
          unitId: "A-1001",
          company: "",
        }),
      })
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sent.length).toBe(2);
    expect(sent[0]?.to).toBe("sales@aurevia.example");
    expect(sent[0]?.replyTo).toBe("rohan@example.com");
    expect(sent[1]?.to).toBe("rohan@example.com");
  });

  it("POST /api/bookings returns 422 for invalid input and honeypot", async () => {
    let called = false;
    const app = createApp({
      mailer: {
        isConfigured: () => true,
        async sendMail() {
          called = true;
        },
      },
    });

    const invalidRes = await app.handle(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "A", email: "bad", phone: "12", preferredDate: "2020-01-01" }),
      })
    );
    expect(invalidRes.status).toBe(422);

    const botRes = await app.handle(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Bot",
          email: "bot@example.com",
          phone: "9849012345",
          preferredDate: futureDateString(2),
          company: "Spam Corp",
        }),
      })
    );
    expect(botRes.status).toBe(422);
    expect(called).toBe(false);
  });

  it("POST /api/bookings returns 429 on rate limit burst", async () => {
    const app = createApp({
      mailer: { isConfigured: () => true, async sendMail() {} },
      mailTo: "sales@aurevia.example",
      rateLimiter: new IpRateLimiter({ windowMs: 600_000, maxRequests: 2 }),
    });

    const send = () =>
      app.handle(
        new Request("http://localhost/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.7" },
          body: JSON.stringify({
            name: "Rohan Sharma",
            email: "rohan@example.com",
            phone: "9849012345",
            preferredDate: futureDateString(2),
          }),
        })
      );

    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(429);
  });

  it("POST /api/bookings returns 502 with generic message when SMTP fails", async () => {
    const app = createApp({
      mailer: {
        isConfigured: () => true,
        async sendMail() {
          throw new Error("EAUTH Invalid login");
        },
      },
      mailTo: "sales@aurevia.example",
    });

    const res = await app.handle(
      new Request("http://localhost/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Rohan Sharma",
          email: "rohan@example.com",
          phone: "9849012345",
          preferredDate: futureDateString(2),
        }),
      })
    );
    expect(res.status).toBe(502);
    const data = (await res.json()) as { ok: boolean; message: string };
    expect(data.ok).toBe(false);
    expect(data.message).not.toContain("EAUTH");
  });
});
