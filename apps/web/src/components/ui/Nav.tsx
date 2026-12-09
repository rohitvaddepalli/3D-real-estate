"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { PROJECT_INFO } from "@/lib/units";

export default function Nav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 border-b border-ivory/10 bg-ink/80 text-ivory backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
        <Link
          href="/"
          className="font-display text-lg font-extrabold tracking-[0.14em] uppercase text-ivory sm:text-xl"
        >
          {PROJECT_INFO.shortName}
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          <Link
            href="/#about"
            className="text-sm text-muted transition hover:text-ivory"
          >
            About
          </Link>
          <Link
            href="/explore?tower=A&level=10"
            className="text-sm text-muted transition hover:text-ivory"
          >
            Explore
          </Link>
          <Link
            href="/room"
            className="text-sm text-muted transition hover:text-ivory"
          >
            3D Room
          </Link>
          <Link
            href="/contact"
            className="text-sm text-muted transition hover:text-ivory"
          >
            Contact
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center rounded-[4px] bg-brass px-5 text-xs font-bold uppercase tracking-wider text-ink transition hover:brightness-110"
          >
            Book a viewing
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center rounded-[4px] bg-brass px-4 text-xs font-medium text-ink"
          >
            Book
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-ivory/15 text-ivory"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          aria-label="Mobile navigation"
          className="flex flex-col gap-3 border-t border-ivory/10 bg-surface px-4 py-5 md:hidden"
        >
          <Link
            href="/#about"
            onClick={() => setOpen(false)}
            className="py-2 text-base text-ivory"
          >
            About
          </Link>
          <Link
            href="/explore?tower=A&level=10"
            onClick={() => setOpen(false)}
            className="py-2 text-base text-ivory"
          >
            Explore floors
          </Link>
          <Link
            href="/room"
            onClick={() => setOpen(false)}
            className="py-2 text-base text-ivory"
          >
            3D Room
          </Link>
          <Link
            href="/contact"
            onClick={() => setOpen(false)}
            className="py-2 text-base text-ivory"
          >
            Contact
          </Link>
        </nav>
      )}
    </header>
  );
}
