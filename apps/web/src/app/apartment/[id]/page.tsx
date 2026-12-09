import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import Nav from "@/components/ui/Nav";
import FloorPlanSVG from "@/components/plan/FloorPlanSVG";
import InlineInteriorViewer from "@/components/three/InlineInteriorViewer";
import { getPlanRooms } from "@/lib/plans";
import { getUnitById, PROJECT_INFO, STATUS_META } from "@/lib/units";

async function ApartmentContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const unit = getUnitById(id);

  if (!unit) {
    notFound();
  }

  const rooms = getPlanRooms(unit.type, unit.position);
  const status = STATUS_META[unit.status];
  const ctaLabel = unit.status === "sold" ? "Join waitlist" : "Book a viewing";

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <Nav />

      <InlineInteriorViewer
        unitId={unit.id}
        tower={unit.tower}
        level={unit.level}
        unitType={unit.type}
        position={unit.position}
        status={unit.status}
      />

      <main
        id="apartment-plan"
        className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-8 sm:pt-14 sm:pb-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory/10 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-brass">
              Tower {unit.tower} · Level {unit.level.toString().padStart(2, "0")}
            </p>
            <h1 className="mt-2 font-display text-4xl font-extrabold uppercase tracking-tight text-ivory sm:text-5xl">
              Residence {unit.id}{" "}
              <span className="font-serif font-normal italic lowercase text-brass">
                — {unit.type}
              </span>
            </h1>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-[4px] border px-3 py-1.5 text-xs font-medium ${status.badgeClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${status.dotClass}`} />
            {status.label}
          </span>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">

          <div className="rounded-[4px] border border-ivory/15 bg-surface p-4 sm:p-6 lg:col-span-8">
            <FloorPlanSVG
              rooms={rooms}
              unitId={unit.id}
              unitType={unit.type}
              position={unit.position}
            />
            <p className="mt-3 text-xs text-muted">{PROJECT_INFO.disclaimer}</p>
          </div>

          <aside className="space-y-6 rounded-[4px] border border-ivory/15 bg-surface p-6 lg:col-span-4">
            <dl className="grid grid-cols-2 gap-4 border-b border-ivory/10 pb-5 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">Area</dt>
                <dd className="mt-1 text-lg font-medium tabular-nums text-ivory">
                  {unit.areaSqFt.toLocaleString()} sq ft
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">Bedrooms</dt>
                <dd className="mt-1 text-lg font-medium tabular-nums text-ivory">
                  {unit.bedrooms}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">Bathrooms</dt>
                <dd className="mt-1 text-lg font-medium tabular-nums text-ivory">
                  {unit.bathrooms}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">Balconies</dt>
                <dd className="mt-1 text-lg font-medium tabular-nums text-ivory">
                  {unit.balconies}
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <Link
                href={`/tour/${unit.id}?room=living`}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] border border-brass px-5 text-sm font-medium text-ivory transition hover:bg-brass/15"
              >
                <Eye className="h-4 w-4" />
                <span>Full-screen 360° tour</span>
              </Link>

              <Link
                href="/room"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] border border-ivory/20 px-5 text-sm font-medium text-ivory transition hover:border-brass"
              >
                <span>Explore 3D living room</span>
              </Link>

              <Link
                href={`/contact?unit=${unit.id}`}
                className="inline-flex h-11 w-full items-center justify-center rounded-[4px] bg-brass px-5 text-sm font-medium text-ink transition hover:brightness-105"
              >
                {ctaLabel}
              </Link>
            </div>

            <div className="border-t border-ivory/10 pt-4">
              <h2 className="text-xs uppercase tracking-[0.14em] text-muted">
                Room Dimensions
              </h2>
              <ul className="mt-3 space-y-1.5 text-xs">
                {rooms.map((r, i) => (
                  <li key={`${r.name}-${i}`} className="flex justify-between">
                    <span className="text-ivory">{r.name}</span>
                    <span className="tabular-nums text-muted">
                      {r.w}&apos; × {r.h}&apos;
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function ApartmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-ink font-mono text-xs uppercase tracking-[0.16em] text-brass">
          Loading residence…
        </div>
      }
    >
      <ApartmentContent params={params} />
    </Suspense>
  );
}
