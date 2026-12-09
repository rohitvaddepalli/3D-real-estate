"use client";

import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Nav from "@/components/ui/Nav";
import { submitBooking } from "@/lib/api";
import { getUnitById, PROJECT_INFO } from "@/lib/units";

function getTodayIstDate(): string {
  const istMs = Date.now() + 330 * 60_000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function ContactFormContent() {
  const searchParams = useSearchParams();
  const initialUnitId = searchParams.get("unit") ?? "";
  const unit = getUnitById(initialUnitId);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [message, setMessage] = useState("");
  const [unitId, setUnitId] = useState(unit ? unit.id : initialUnitId);
  const [company, setCompany] = useState("");

  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;

    setStatus("sending");
    setErrorMessage("");

    try {
      const { status: httpStatus, data } = await submitBooking({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        preferredDate,
        message: message.trim(),
        unitId: unitId.trim() || undefined,
        company,
      });

      if (httpStatus === 200 && data.ok) {
        setStatus("success");
        return;
      }

      setStatus("error");
      setErrorMessage(
        data.errors?.[0]?.message ??
          data.message ??
          "Could not send your request. Your inputs have been kept."
      );
    } catch {
      setStatus("error");
      setErrorMessage("Network error while contacting the booking service.");
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pt-24 pb-16 sm:px-8">
      <div className="grid gap-8 lg:grid-cols-12">

        <aside className="flex flex-col justify-between rounded-[4px] border border-ivory/15 bg-surface p-8 lg:col-span-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-brass">
              Private Viewing
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold uppercase tracking-tight text-ivory sm:text-5xl">
              {PROJECT_INFO.name}
            </h1>
            <p className="mt-3 text-base text-muted">{PROJECT_INFO.tagline}</p>

            {unit && (
              <div className="mt-8 rounded-[4px] border border-brass/35 bg-ink p-4 text-sm">
                <p className="text-xs uppercase tracking-[0.14em] text-brass">
                  Selected Residence
                </p>
                <p className="mt-1 font-serif text-2xl text-ivory">{unit.id}</p>
                <p className="text-muted">
                  Tower {unit.tower} · Level {unit.level} · {unit.type} (
                  {unit.areaSqFt.toLocaleString()} sq ft)
                </p>
              </div>
            )}
          </div>

          <p className="mt-8 border-t border-ivory/10 pt-5 text-xs text-muted">
            {PROJECT_INFO.disclaimer}
          </p>
        </aside>

        <div className="rounded-[4px] border border-ivory/15 bg-surface p-8 lg:col-span-7">
          {status === "success" ? (
            <div role="status" className="py-10">
              <CheckCircle2 className="h-10 w-10 text-available" />
              <h2 className="mt-4 font-serif text-3xl text-ivory">
                Viewing request sent
              </h2>
              <p className="mt-2 text-sm text-muted">
                Our residence team has received your request for {preferredDate} and will contact you shortly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatus("idle");
                  setMessage("");
                }}
                className="mt-6 inline-flex h-11 items-center rounded-[4px] border border-brass px-5 text-sm font-medium text-ivory hover:bg-brass/15"
              >
                Send another request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {status === "error" && errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[4px] border border-reserved/40 bg-reserved/15 p-3.5 text-sm text-ivory"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-reserved" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="hidden" aria-hidden="true">
                <label htmlFor="company">Company</label>
                <input
                  id="company"
                  name="company"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="block text-xs uppercase tracking-[0.12em] text-muted">
                    Full Name *
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Rao"
                    className="mt-2 h-11 w-full rounded-[4px] border border-ivory/15 bg-ink px-3.5 text-sm text-ivory placeholder:text-muted/50 focus:border-brass focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-xs uppercase tracking-[0.12em] text-muted">
                    Email *
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ananya@example.com"
                    className="mt-2 h-11 w-full rounded-[4px] border border-ivory/15 bg-ink px-3.5 text-sm text-ivory placeholder:text-muted/50 focus:border-brass focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="phone" className="block text-xs uppercase tracking-[0.12em] text-muted">
                    Phone *
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    minLength={7}
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98490 12345"
                    className="mt-2 h-11 w-full rounded-[4px] border border-ivory/15 bg-ink px-3.5 text-sm text-ivory placeholder:text-muted/50 focus:border-brass focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="preferredDate" className="block text-xs uppercase tracking-[0.12em] text-muted">
                    Preferred Date (IST) *
                  </label>
                  <input
                    id="preferredDate"
                    type="date"
                    required
                    min={getTodayIstDate()}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="mt-2 h-11 w-full rounded-[4px] border border-ivory/15 bg-ink px-3.5 text-sm tabular-nums text-ivory focus:border-brass focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="unitId" className="block text-xs uppercase tracking-[0.12em] text-muted">
                  Unit ID (optional)
                </label>
                <input
                  id="unitId"
                  type="text"
                  maxLength={32}
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  placeholder="e.g. A-1001"
                  className="mt-2 h-11 w-full rounded-[4px] border border-ivory/15 bg-ink px-3.5 text-sm text-ivory placeholder:text-muted/50 focus:border-brass focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="message" className="block text-xs uppercase tracking-[0.12em] text-muted">
                  Message (optional)
                </label>
                <textarea
                  id="message"
                  rows={4}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share preferred timing or questions."
                  className="mt-2 w-full rounded-[4px] border border-ivory/15 bg-ink p-3.5 text-sm text-ivory placeholder:text-muted/50 focus:border-brass focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={status === "sending"}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-brass px-6 text-sm font-medium text-ink transition hover:brightness-105 disabled:opacity-60 sm:w-auto"
              >
                {status === "sending" && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{status === "sending" ? "Sending…" : "Book a viewing"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-ink text-ivory">
      <Nav />
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center text-xs uppercase tracking-[0.16em] text-brass">
            Loading booking form…
          </div>
        }
      >
        <ContactFormContent />
      </Suspense>
    </div>
  );
}
