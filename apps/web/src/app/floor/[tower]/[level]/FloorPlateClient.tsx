"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Nav from "@/components/ui/Nav";
import UnitCard from "@/components/ui/UnitCard";

const FloorCorridor3D = dynamic(
  () => import("@/components/three/FloorCorridor3D"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] w-full items-center justify-center rounded-[4px] bg-ink font-mono text-xs uppercase tracking-[0.16em] text-brass sm:h-[520px]">
        Loading 3D Corridor…
      </div>
    ),
  }
);
import {
  PROJECT_INFO,
  STATUS_META,
  type ApartmentUnit,
  type TowerId,
  type UnitType,
} from "@/lib/units";

const PLATE_RECTS: Record<
  ApartmentUnit["position"],
  { x: number; y: number; w: number; h: number }
> = {
  "01": { x: 20, y: 20, w: 190, h: 130 },
  "02": { x: 270, y: 20, w: 190, h: 130 },
  "03": { x: 20, y: 190, w: 190, h: 130 },
  "04": { x: 270, y: 190, w: 190, h: 130 },
};

const PLAN_IMAGE_BY_TYPE: Record<UnitType, string> = {
  "3 Bed Corner": "/images/plan-3bed-corner.jpg",
  "2 Bed Classic": "/images/plan-2bed-classic.jpg",
  "2 Bed Study": "/images/plan-2bed-study.jpg",
};

export default function FloorPlateClient({
  tower,
  level,
  units,
}: {
  tower: TowerId;
  level: number;
  units: ApartmentUnit[];
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>(units[0]?.id ?? "");
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const activeUnit = units.find((u) => u.id === selectedId) ?? units[0];

  const enterHouse = (unitId: string) => {
    router.push(`/apartment/${unitId}`);
  };

  const prefetchHouse = (unitId: string) => {
    setSelectedId(unitId);
    router.prefetch(`/apartment/${unitId}`);
  };

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <Nav />

      <main className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href={`/explore?tower=${tower}&level=${level}`}
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-brass hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Tower {tower} Explorer</span>
            </Link>
            <h1 className="mt-3 font-display text-3xl font-extrabold uppercase tracking-tight text-ivory sm:text-5xl">
              Tower {tower} · Level {level.toString().padStart(2, "0")}
            </h1>
            <p className="mt-1 text-sm text-muted">
              Click any of the four residences to step inside and view the interior &amp; floor plan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            {(["available", "reserved", "sold"] as const).map((st) => (
              <span key={st} className="inline-flex items-center gap-2 text-muted">
                <span className={`h-2.5 w-2.5 rounded-full ${STATUS_META[st].dotClass}`} />
                <span>{STATUS_META[st].label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">

          <div className="rounded-[4px] border border-ivory/15 bg-surface p-4 sm:p-6 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                {viewMode === "3d"
                  ? "3D Residence Corridor · Scroll to move up · Click door to enter"
                  : "Top-Down Floor Plate"}
              </p>
              <div
                role="group"
                aria-label="Floor view mode"
                className="inline-flex rounded-[4px] border border-ivory/15 bg-ink p-1"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("3d")}
                  aria-pressed={viewMode === "3d"}
                  className={`h-8 rounded-[4px] px-3 text-xs font-medium transition ${
                    viewMode === "3d"
                      ? "bg-brass font-bold text-ink"
                      : "text-muted hover:text-ivory"
                  }`}
                >
                  3D Corridor
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("2d")}
                  aria-pressed={viewMode === "2d"}
                  className={`h-8 rounded-[4px] px-3 text-xs font-medium transition ${
                    viewMode === "2d"
                      ? "bg-brass font-bold text-ink"
                      : "text-muted hover:text-ivory"
                  }`}
                >
                  2D Floor Plan
                </button>
              </div>
            </div>

            {viewMode === "3d" ? (
              <FloorCorridor3D
                units={units}
                selectedUnitId={activeUnit?.id ?? ""}
                onSelectUnit={prefetchHouse}
                onEnterUnit={enterHouse}
              />
            ) : (
            <svg
              viewBox="0 0 480 340"
              className="h-auto w-full rounded-[4px] border border-ivory/10 bg-ink"
              role="img"
              aria-label={`Top-down floor plate for Tower ${tower} Level ${level}`}
            >
              <defs>
                <linearGradient id="boxOverlay" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#070B12" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#070B12" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#070B12" stopOpacity="0.88" />
                </linearGradient>
                {units.map((unit) => {
                  const rect = PLATE_RECTS[unit.position];
                  return (
                    <clipPath key={`clip-${unit.id}`} id={`clip-${unit.id}`}>
                      <rect
                        x={rect.x}
                        y={rect.y}
                        width={rect.w}
                        height={rect.h}
                        rx={4}
                      />
                    </clipPath>
                  );
                })}
              </defs>

              <rect
                x="220"
                y="20"
                width="40"
                height="300"
                fill="#0F1624"
                stroke="#8E9BAE"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              <text
                x="240"
                y="174"
                textAnchor="middle"
                fill="#8E9BAE"
                fontSize="9"
                letterSpacing="1.5"
              >
                CORE
              </text>

              {units.map((unit) => {
                const rect = PLATE_RECTS[unit.position];
                const isSelected = unit.id === activeUnit?.id;
                const statusMeta = STATUS_META[unit.status];
                const planImg = PLAN_IMAGE_BY_TYPE[unit.type];
                const isMirrored = unit.position === "04";

                return (
                  <g
                    key={unit.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Enter ${unit.id}, ${unit.type}, ${unit.areaSqFt} sq ft, ${statusMeta.label}`}
                    onClick={() => enterHouse(unit.id)}
                    onMouseEnter={() => prefetchHouse(unit.id)}
                    onFocus={() => prefetchHouse(unit.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        enterHouse(unit.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >

                    <g clipPath={`url(#clip-${unit.id})`}>
                      <image
                        href={planImg}
                        x={rect.x}
                        y={rect.y}
                        width={rect.w}
                        height={rect.h}
                        preserveAspectRatio="xMidYMid slice"
                        transform={
                          isMirrored
                            ? `translate(${rect.x * 2 + rect.w}, 0) scale(-1, 1)`
                            : undefined
                        }
                      />
                      <rect
                        x={rect.x}
                        y={rect.y}
                        width={rect.w}
                        height={rect.h}
                        fill="url(#boxOverlay)"
                      />
                    </g>

                    <rect
                      x={rect.x}
                      y={rect.y}
                      width={rect.w}
                      height={rect.h}
                      rx={4}
                      fill="none"
                      stroke={isSelected ? "#FF5A2C" : statusMeta.colorHex}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />

                    <text
                      x={rect.x + 12}
                      y={rect.y + 26}
                      fill="#F3F5F8"
                      fontSize="15"
                      fontWeight="800"
                    >
                      {unit.id}
                    </text>
                    <text
                      x={rect.x + 12}
                      y={rect.y + 44}
                      fill="#F3F5F8"
                      fontSize="10.5"
                      fontWeight="500"
                    >
                      {unit.type}
                    </text>
                    <text
                      x={rect.x + 12}
                      y={rect.y + 60}
                      fill="#CBD5E1"
                      fontSize="10"
                    >
                      {unit.areaSqFt.toLocaleString()} sq ft · {unit.bedrooms} Bed
                    </text>
                    <text
                      x={rect.x + 12}
                      y={rect.y + 114}
                      fill={statusMeta.colorHex}
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {statusMeta.label.toUpperCase()} · CLICK TO ENTER
                    </text>
                  </g>
                );
              })}
            </svg>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {units.map((unit) => {
                const active = unit.id === activeUnit?.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => enterHouse(unit.id)}
                    onMouseEnter={() => prefetchHouse(unit.id)}
                    className={`h-11 rounded-[4px] border px-3 text-xs font-medium transition ${
                      active
                        ? "border-brass bg-brass text-ink font-bold"
                        : "border-ivory/15 bg-ink text-ivory hover:border-brass/60"
                    }`}
                  >
                    Enter {unit.id}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            {activeUnit && <UnitCard unit={activeUnit} ctaLabel="Step inside residence" />}
            <p className="mt-4 text-xs text-muted">{PROJECT_INFO.disclaimer}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
