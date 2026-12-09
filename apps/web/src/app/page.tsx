"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import Nav from "@/components/ui/Nav";
import LightingSwitch from "@/components/ui/LightingSwitch";
import { useExplorerStore } from "@/lib/store";
import { PROJECT_INFO, type TowerId } from "@/lib/units";

const Scene = dynamic(() => import("@/components/three/Scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-ink text-xs uppercase tracking-[0.16em] text-brass">
      Loading 3D Residences…
    </div>
  ),
});

export default function HomePage() {
  const router = useRouter();
  const hoveredFloor = useExplorerStore((s) => s.hoveredFloor);
  const [zoomTarget, setZoomTarget] = useState<{
    tower: TowerId;
    level: number;
  } | null>(null);

  useEffect(() => {
    router.prefetch("/explore?tower=A&level=10");
    router.prefetch("/contact");
  }, [router]);

  useEffect(() => {
    if (hoveredFloor) {
      router.prefetch(`/floor/${hoveredFloor.tower}/${hoveredFloor.level}`);
    }
  }, [hoveredFloor, router]);

  const handleSelectFloorFromHero = (tower: TowerId, level: number) => {
    const targetPath = `/floor/${tower}/${level}`;
    router.prefetch(targetPath);
    setZoomTarget({ tower, level });
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduced ? 80 : 1050;
    window.setTimeout(() => {
      router.push(targetPath);
    }, delay);
  };

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <Nav />

      <section className="relative h-screen min-h-[640px] w-full overflow-hidden">
        <div className="absolute inset-0">
          <Scene
            mode="hero"
            interactive
            zoomTarget={zoomTarget}
            onSelectLevel={handleSelectFloorFromHero}
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent"
        />

        <div className="absolute top-20 right-4 z-20 flex flex-col items-end gap-2 sm:right-8">
          <LightingSwitch />
          {(zoomTarget || hoveredFloor) && (
            <div className="rounded-[4px] border border-brass/50 bg-surface/90 px-3.5 py-2 text-xs text-ivory backdrop-blur-md">
              {zoomTarget ? (
                <span>
                  Zooming to{" "}
                  <strong className="text-brass">
                    Tower {zoomTarget.tower} · Level {zoomTarget.level}
                  </strong>
                  …
                </span>
              ) : (
                <span>
                  Tower {hoveredFloor?.tower} · Level {hoveredFloor?.level} —{" "}
                  <span className="text-brass">Click to view residences</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-12 sm:px-8 sm:pb-16">
          <div className="pointer-events-auto flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-brass">
                {PROJECT_INFO.shortName} · TOWERS A &amp; B
              </p>
              <h1 className="mt-2 font-display text-[clamp(2.5rem,7vw,5.75rem)] font-extrabold uppercase leading-[0.95] tracking-tight text-ivory">
                Aurevia{" "}
                <span className="font-serif font-normal italic lowercase text-brass">
                  residences
                </span>
              </h1>
              <p className="mt-3 text-base text-muted sm:text-lg">
                {PROJECT_INFO.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/explore?tower=A&level=10"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-[4px] bg-brass px-6 text-sm font-medium text-ink transition hover:brightness-105"
              >
                <span>Explore floors</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-12 items-center justify-center rounded-[4px] border border-brass px-6 text-sm font-medium text-ivory transition hover:bg-brass/15"
              >
                Book a viewing
              </Link>
            </div>
          </div>

          <p className="mt-4 text-xs text-muted">
            Click any floor on either tower to zoom in · Drag to orbit · Scroll to zoom
          </p>
        </div>
      </section>

      <section id="about" className="border-t border-ivory/10 bg-surface py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-brass">
                Architectural Concept
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold uppercase leading-tight tracking-tight text-ivory sm:text-5xl">
                Two twenty-storey towers{" "}
                <span className="font-serif font-normal italic lowercase text-brass">
                  &amp;
                </span>{" "}
                limestone podium.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-base leading-relaxed text-muted">
                Aurevia Residences pairs slender glass-and-limestone volumes with
                a landscaped courtyard pool. Click any floor directly on the
                buildings to zoom in, inspect the four residences, and step inside
                each home.
              </p>
            </div>
          </div>

          <div className="mt-12 grid gap-6 border-t border-ivory/10 pt-8 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">Residences</p>
              <p className="mt-1 font-serif text-3xl text-ivory">160 Homes</p>
              <p className="mt-1 text-sm text-muted">Towers A &amp; B · Levels 1–20</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">Layouts</p>
              <p className="mt-1 font-serif text-3xl tabular-nums text-ivory">
                1,380–2,150 sq ft
              </p>
              <p className="mt-1 text-sm text-muted">2 Bed Classic, 2 Bed Study &amp; 3 Bed Corner</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">Disclaimer</p>
              <p className="mt-1 font-serif text-2xl text-ivory">Concept Demo</p>
              <p className="mt-1 text-sm text-muted">{PROJECT_INFO.disclaimer}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
