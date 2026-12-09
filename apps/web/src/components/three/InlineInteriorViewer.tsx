"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDown, ArrowLeft, Maximize2, MoveHorizontal } from "lucide-react";
import LightingSwitch from "@/components/ui/LightingSwitch";
import type { ApartmentFocusZone } from "@/components/three/Apartment3DScene";
import { STATUS_META, type TowerId, type UnitPosition, type UnitType, type UnitStatus } from "@/lib/units";

const Apartment3DScene = dynamic(
  () => import("@/components/three/Apartment3DScene"),
  { ssr: false }
);

const FOCUS_TABS: Array<{ id: ApartmentFocusZone; label: string }> = [
  { id: "residence", label: "Full Residence" },
  { id: "living", label: "Living + Kitchen" },
  { id: "bedroom", label: "Master Bedroom" },
];

export default function InlineInteriorViewer({
  unitId,
  tower,
  level,
  unitType,
  position,
  status,
}: {
  unitId: string;
  tower: TowerId;
  level: number;
  unitType: UnitType;
  position: UnitPosition;
  status: UnitStatus;
}) {
  const [focusZone, setFocusZone] = useState<ApartmentFocusZone>("residence");
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAzimuthRef = useRef(0);

  const statusMeta = STATUS_META[status];

  const handleReady = useCallback(() => {
    setLoading(false);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      scrollAzimuthRef.current = progress * Math.PI * 1.5;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tourRoomParam = focusZone === "bedroom" ? "bedroom" : "living";

  return (
    <section
      ref={containerRef}
      aria-label={`Interactive 3D residence model of ${unitId}`}
      className="relative h-[165vh] w-full bg-ink"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">

        <div className="absolute inset-0">
          <Apartment3DScene
            unitType={unitType}
            position={position}
            focusZone={focusZone}
            scrollAzimuthRef={scrollAzimuthRef}
            onReady={handleReady}
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-ink/75 via-ink/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-ink/80 via-ink/30 to-transparent"
        />

        <div className="pointer-events-none absolute inset-x-0 top-20 z-20 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            <Link
              href={`/floor/${tower}/${level}`}
              className="inline-flex h-10 items-center gap-2 rounded-[4px] border border-ivory/20 bg-ink/75 px-3.5 text-xs font-medium text-ivory backdrop-blur-md transition hover:border-brass"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                Tower {tower} · Level {level}
              </span>
            </Link>

            <div className="rounded-[4px] border border-ivory/15 bg-ink/75 px-3.5 py-2 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-base font-bold text-ivory">
                  {unitId}
                </span>
                <span className="text-xs text-muted">· {unitType}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                  {statusMeta.label}
                </span>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Residence camera focus"
              className="inline-flex rounded-[4px] border border-ivory/20 bg-ink/75 p-1 backdrop-blur-md"
            >
              {FOCUS_TABS.map((tab) => {
                const active = tab.id === focusZone;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setFocusZone(tab.id)}
                    className={`h-9 rounded-[4px] px-3 text-xs font-medium transition ${
                      active ? "bg-brass text-ink" : "text-ivory/80 hover:text-ivory"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <LightingSwitch />

            <Link
              href={`/tour/${unitId}?room=${tourRoomParam}`}
              className="inline-flex h-11 items-center gap-1.5 rounded-[4px] border border-ivory/20 bg-ink/75 px-3.5 text-xs font-medium text-ivory backdrop-blur-md transition hover:border-brass"
            >
              <Maximize2 className="h-3.5 w-3.5 text-brass" />
              <span className="hidden sm:inline">360° Tour</span>
            </Link>
          </div>
        </div>

        {loading && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-ink/65 text-xs uppercase tracking-[0.16em] text-brass">
            Loading 3D Residence…
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex items-center gap-2 rounded-[4px] border border-ivory/15 bg-ink/75 px-3.5 py-2 text-xs text-ivory backdrop-blur-md">
            <MoveHorizontal className="h-3.5 w-3.5 text-brass" />
            <span>Scroll or drag to orbit 360° around residence</span>
          </div>

          <a
            href="#apartment-plan"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-[4px] border border-brass/50 bg-ink/80 px-4 py-2 text-xs font-medium text-ivory backdrop-blur-md transition hover:bg-brass hover:text-ink"
          >
            <span>Scroll down for floor plan &amp; details</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
