"use client";

import { useState } from "react";
import type { PlanRoom } from "@/lib/plans";
import type { UnitPosition, UnitType } from "@/lib/units";

const PLAN_IMAGE_BY_TYPE: Record<UnitType, string> = {
  "3 Bed Corner": "/images/plan-3bed-corner.jpg",
  "2 Bed Classic": "/images/plan-2bed-classic.jpg",
  "2 Bed Study": "/images/plan-2bed-study.jpg",
};

export default function FloorPlanSVG({
  rooms,
  unitId,
  unitType,
  position,
}: {
  rooms: PlanRoom[];
  unitId: string;
  unitType: UnitType;
  position: UnitPosition;
}) {
  const [viewMode, setViewMode] = useState<"3d" | "blueprint">("3d");
  const planImage = PLAN_IMAGE_BY_TYPE[unitType];
  const isMirrored = position === "04";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
          Floor Plan · {unitType}
        </p>
        <div
          role="group"
          aria-label="Floor plan view mode"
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
            3D Interior
          </button>
          <button
            type="button"
            onClick={() => setViewMode("blueprint")}
            aria-pressed={viewMode === "blueprint"}
            className={`h-8 rounded-[4px] px-3 text-xs font-medium transition ${
              viewMode === "blueprint"
                ? "bg-brass font-bold text-ink"
                : "text-muted hover:text-ivory"
            }`}
          >
            Blueprint
          </button>
        </div>
      </div>

      {viewMode === "3d" ? (
        <div className="overflow-hidden rounded-[4px] border border-ivory/15 bg-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={planImage}
            alt={`3D top-down architectural floor plan for Residence ${unitId} (${unitType})`}
            className={`h-auto w-full object-cover ${isMirrored ? "-scale-x-100" : ""}`}
          />
        </div>
      ) : (
        <svg
          viewBox="0 0 50 43"
          className="h-auto w-full rounded-[4px] border border-ivory/15 bg-ink"
          role="img"
          aria-label={`Blueprint floor plan for Residence ${unitId}`}
        >
          <defs>
            <pattern
              id="balconyGrid"
              width="1.5"
              height="1.5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="1.5"
                stroke="#FF5A2C"
                strokeOpacity="0.4"
                strokeWidth="0.2"
              />
            </pattern>
          </defs>

          {rooms.map((room, idx) => {
            const isBalcony = room.kind === "balcony";
            const fill = isBalcony
              ? "url(#balconyGrid)"
              : room.kind === "bath" || room.kind === "passage"
                ? "#0B111C"
                : "#0F1624";

            return (
              <g key={`${room.name}-${idx}`}>
                <rect
                  x={room.x}
                  y={room.y}
                  width={room.w}
                  height={room.h}
                  fill={fill}
                  stroke="#536885"
                  strokeOpacity={isBalcony ? 0.55 : 0.85}
                  strokeWidth="0.22"
                />
                <text
                  x={room.x + room.w / 2}
                  y={room.y + room.h / 2 - 0.3}
                  textAnchor="middle"
                  fill="#F3F5F8"
                  fontSize="1.45"
                  fontWeight="600"
                >
                  {room.name}
                </text>
                <text
                  x={room.x + room.w / 2}
                  y={room.y + room.h / 2 + 1.4}
                  textAnchor="middle"
                  fill="#8E9BAE"
                  fontSize="1.15"
                >
                  {room.w}&apos; × {room.h}&apos;
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
