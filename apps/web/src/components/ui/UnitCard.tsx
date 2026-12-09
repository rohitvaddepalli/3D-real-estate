import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STATUS_META, type ApartmentUnit } from "@/lib/units";

interface UnitCardProps {
  unit: ApartmentUnit;
  ctaLabel?: string;
}

export default function UnitCard({ unit, ctaLabel = "View apartment plan" }: UnitCardProps) {
  const status = STATUS_META[unit.status];

  return (
    <div className="rounded-[4px] border border-ivory/15 bg-surface p-5 text-ivory">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-brass">
          Tower {unit.tower} · Level {unit.level.toString().padStart(2, "0")}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-0.5 text-xs font-medium ${status.badgeClass}`}
        >
          <span className={`h-2 w-2 rounded-full ${status.dotClass}`} />
          {status.label}
        </span>
      </div>

      <h3 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ivory">{unit.id}</h3>
      <p className="mt-1 text-sm text-muted">{unit.type}</p>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-ivory/10 py-4 text-sm">
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Area</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-ivory">
            {unit.areaSqFt.toLocaleString()} sq ft
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Bedrooms</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-ivory">{unit.bedrooms}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Bathrooms</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-ivory">{unit.bathrooms}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Balconies</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-ivory">{unit.balconies}</dd>
        </div>
      </dl>

      <Link
        href={`/apartment/${unit.id}`}
        className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-brass px-5 text-sm font-medium text-ink transition hover:brightness-105"
      >
        <span>{ctaLabel}</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
