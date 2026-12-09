export interface BookingInput {
  name: string;
  email: string;
  phone: string;
  preferredDate: string;
  message: string;
  unitId?: string;
  company?: string;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function sanitizeText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export function getTodayIstDateString(now = new Date()): string {

  const istMs = now.getTime() + 330 * 60_000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export function isValidIstDateTodayOrLater(dateStr: string, now = new Date()): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;

  const [y, m, d] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== m - 1 ||
    parsed.getUTCDate() !== d
  ) {
    return false;
  }

  return dateStr >= getTodayIstDateString(now);
}

export function validateBookingPayload(
  raw: unknown,
  now = new Date()
):
  | { ok: true; data: BookingInput }
  | { ok: false; issues: ValidationIssue[]; isHoneypot?: boolean } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      issues: [{ field: "body", message: "Request body must be a JSON object." }],
    };
  }

  const record = raw as Record<string, unknown>;
  const issues: ValidationIssue[] = [];

  const company = typeof record.company === "string" ? record.company.trim() : "";
  if (company.length > 0) {
    return {
      ok: false,
      isHoneypot: true,
      issues: [{ field: "company", message: "Invalid submission." }],
    };
  }

  const name = typeof record.name === "string" ? stripHeaderBreaks(sanitizeText(record.name)) : "";
  if (name.length < 2 || name.length > 80) {
    issues.push({ field: "name", message: "Name must be between 2 and 80 characters." });
  }

  const email =
    typeof record.email === "string"
      ? stripHeaderBreaks(sanitizeText(record.email)).toLowerCase()
      : "";
  if (!email || email.length > 120 || !EMAIL_REGEX.test(email)) {
    issues.push({ field: "email", message: "Please enter a valid email address." });
  }

  const phone = typeof record.phone === "string" ? sanitizeText(record.phone) : "";
  const digits = phone.replace(/\D/g, "");
  if (!PHONE_REGEX.test(phone) || digits.length < 7 || digits.length > 15) {
    issues.push({ field: "phone", message: "Phone must be 7–20 characters with digits." });
  }

  const preferredDate =
    typeof record.preferredDate === "string" ? sanitizeText(record.preferredDate) : "";
  if (!isValidIstDateTodayOrLater(preferredDate, now)) {
    issues.push({
      field: "preferredDate",
      message: "Preferred date must be today or later (IST).",
    });
  }

  const message = typeof record.message === "string" ? sanitizeText(record.message) : "";
  if (message.length > 1000) {
    issues.push({ field: "message", message: "Message must be 1,000 characters or fewer." });
  }

  let unitId: string | undefined;
  if (record.unitId !== undefined && record.unitId !== null && record.unitId !== "") {
    if (typeof record.unitId === "string" && sanitizeText(record.unitId).length <= 32) {
      unitId = stripHeaderBreaks(sanitizeText(record.unitId));
    } else {
      issues.push({ field: "unitId", message: "Invalid unit ID." });
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      phone,
      preferredDate,
      message,
      unitId,
      company: "",
    },
  };
}
