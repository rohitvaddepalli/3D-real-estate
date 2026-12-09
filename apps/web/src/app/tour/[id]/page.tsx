"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, MoveHorizontal } from "lucide-react";
import { TOUR_ROOMS } from "@/lib/plans";
import { getUnitById } from "@/lib/units";

const Panorama = dynamic(() => import("@/components/three/Panorama"), {
  ssr: false,
});

function TourContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  const unitId = params?.id ?? "A-1001";
  const unit = getUnitById(unitId);
  const rawRoom = searchParams.get("room");
  const activeRoom =
    TOUR_ROOMS.find((r) => r.id === rawRoom) ?? TOUR_ROOMS[0];

  const [loading, setLoading] = useState(true);

  const handleLoaded = useCallback(() => {
    setLoading(false);
  }, []);

  useEffect(() => {
    const other = TOUR_ROOMS.find((r) => r.id !== activeRoom.id);
    if (!other) return;
    const img = new window.Image();
    img.src = other.panoramaUrl;
  }, [activeRoom.id]);

  const switchRoom = (roomId: "living" | "bedroom") => {
    if (roomId === activeRoom.id) return;
    setLoading(true);
    router.replace(`/tour/${unitId}?room=${roomId}`, { scroll: false });
  };

  return (
    <div className="relative flex h-screen w-full flex-col bg-ink text-ivory">

      <header className="z-20 flex flex-wrap items-center justify-between gap-3 border-b border-ivory/10 bg-surface/95 px-4 py-3 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-4">
          <Link
            href={unit ? `/apartment/${unit.id}` : "/explore?tower=A&level=10"}
            className="inline-flex h-10 items-center gap-2 rounded-[4px] border border-ivory/15 px-3 text-xs text-ivory hover:border-brass"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-brass">
              360° Tour · {unit ? unit.id : unitId}
            </p>
            <p className="text-xs text-muted">{activeRoom.subtitle}</p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Room scenes"
          className="inline-flex rounded-[4px] border border-ivory/15 bg-ink p-1"
        >
          {TOUR_ROOMS.map((room) => {
            const active = room.id === activeRoom.id;
            return (
              <button
                key={room.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => switchRoom(room.id)}
                className={`h-9 rounded-[4px] px-4 text-xs font-medium transition ${
                  active ? "bg-brass text-ink" : "text-muted hover:text-ivory"
                }`}
              >
                {room.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="relative flex-1">
        <Panorama url={activeRoom.panoramaUrl} onLoaded={handleLoaded} />

        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/60 text-xs uppercase tracking-[0.16em] text-brass">
            Loading {activeRoom.label}…
          </div>
        )}

        <div className="pointer-events-none absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-[4px] border border-ivory/15 bg-surface/90 px-4 py-2 text-xs text-ivory backdrop-blur-md">
          <MoveHorizontal className="h-4 w-4 text-brass" />
          <span>Drag to look around</span>
        </div>
      </div>
    </div>
  );
}

export default function TourPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-ink text-xs uppercase tracking-[0.16em] text-brass">
          Loading 360° tour…
        </div>
      }
    >
      <TourContent />
    </Suspense>
  );
}
