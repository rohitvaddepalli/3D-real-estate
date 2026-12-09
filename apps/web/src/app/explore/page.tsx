"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import Nav from "@/components/ui/Nav";
import LightingSwitch from "@/components/ui/LightingSwitch";
import {
  parseLevelParam,
  parseTowerParam,
  TOTAL_LEVELS,
  TOWERS,
  type TowerId,
} from "@/lib/units";

const Scene = dynamic(() => import("@/components/three/Scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-ink font-mono text-xs uppercase tracking-[0.16em] text-brass">
      Loading 3D Explorer…
    </div>
  ),
});

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedTower = parseTowerParam(searchParams.get("tower"));
  const selectedLevel = parseLevelParam(searchParams.get("level"));

  const updateSelection = (tower: TowerId, level: number) => {
    router.replace(`/explore?tower=${tower}&level=${level}`, { scroll: false });
  };

  const levels = Array.from({ length: TOTAL_LEVELS }, (_, i) => TOTAL_LEVELS - i);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-ink text-ivory">
      <Nav />

      <div className="absolute inset-0 pt-16">
        <Scene
          mode="explore"
          selectedTower={selectedTower}
          selectedLevel={selectedLevel}
          interactive
          onSelectLevel={updateSelection}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-20 z-20 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
        <div
          role="tablist"
          aria-label="Select tower"
          className="pointer-events-auto inline-flex rounded-[4px] border border-ivory/15 bg-surface/90 p-1 backdrop-blur-md"
        >
          {TOWERS.map((t) => {
            const active = t === selectedTower;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => updateSelection(t, selectedLevel)}
                className={`h-10 rounded-[4px] px-4 text-xs font-bold uppercase tracking-wider transition ${
                  active ? "bg-brass text-ink" : "text-muted hover:text-ivory"
                }`}
              >
                Tower {t}
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto">
          <LightingSwitch />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:px-8 md:flex-row md:items-end md:justify-between">

        <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-[4px] border border-ivory/15 bg-surface/90 p-1.5 backdrop-blur-md md:max-w-xl">
          {levels.map((lvl) => {
            const active = lvl === selectedLevel;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => updateSelection(selectedTower, lvl)}
                className={`h-9 shrink-0 rounded-[4px] px-2.5 font-mono text-xs tabular-nums transition ${
                  active
                    ? "bg-brass font-bold text-ink"
                    : "text-muted hover:bg-ink/60 hover:text-ivory"
                }`}
              >
                L{lvl.toString().padStart(2, "0")}
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto flex items-center justify-between gap-5 rounded-[4px] border border-ivory/15 bg-surface/95 px-5 py-3.5 backdrop-blur-md">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brass">
              Tower {selectedTower}
            </p>
            <p className="font-display text-2xl font-extrabold uppercase tracking-tight tabular-nums text-ivory">
              Level {selectedLevel}
            </p>
          </div>
          <Link
            href={`/floor/${selectedTower}/${selectedLevel}`}
            className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-brass px-5 text-xs font-bold uppercase tracking-wider text-ink transition hover:brightness-110"
          >
            <span>View floor plan</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-ink font-mono text-xs uppercase tracking-[0.16em] text-brass">
          Loading explorer…
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
