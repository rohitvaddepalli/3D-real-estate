"use client";

import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import Link from "next/link";
import Image from "next/image";
import { useExplorerStore } from "@/lib/store";
import { useScenePerformance } from "@/lib/useScenePerformance";
import type { TowerId } from "@/lib/units";
import { WebGLErrorBoundary, isWebGLSupported } from "@/components/building/WebGLErrorBoundary";
import Lights from "./Lights";
import Site from "./Site";
import Tower, { TOWER_OFFSET_X } from "./Tower";
import CameraRig from "./CameraRig";

interface SceneProps {
  mode: "hero" | "explore";
  selectedTower?: TowerId;
  selectedLevel?: number;
  zoomTarget?: { tower: TowerId; level: number } | null;
  interactive?: boolean;
  onSelectLevel?: (tower: TowerId, level: number) => void;
}

function WebGLFallback({ mode }: { mode: "hero" | "explore" }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-ink text-ivory">
      <Image
        src="/images/hero-fallback.webp"
        alt="Aurevia Residences architectural render"
        fill
        unoptimized
        className="object-cover opacity-75"
      />
      <div className="relative z-10 rounded-[4px] border border-brass/40 bg-surface/90 px-5 py-3 text-center text-xs text-ivory">
        <p>Interactive 3D is unavailable on this device.</p>
        {mode === "hero" && (
          <Link
            href="/explore?tower=A&level=10"
            className="mt-2 inline-block text-brass underline underline-offset-4"
          >
            Open HTML floor explorer
          </Link>
        )}
      </div>
    </div>
  );
}

export default function Scene({
  mode,
  selectedTower = "A",
  selectedLevel = 10,
  zoomTarget = null,
  interactive = false,
  onSelectLevel,
}: SceneProps) {
  const [webglSupported] = useState(() => isWebGLSupported());
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  const hoveredFloor = useExplorerStore((s) => s.hoveredFloor);
  const setHoveredFloor = useExplorerStore((s) => s.setHoveredFloor);
  const lightingPreset = useExplorerStore((s) => s.lightingPreset);
  const { containerRef, isLite, isPaused, dpr, onDecline } = useScenePerformance();

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!webglSupported) {
    return <WebGLFallback mode={mode} />;
  }

  return (
    <div ref={containerRef} className="h-full w-full">
      <WebGLErrorBoundary fallback={<WebGLFallback mode={mode} />}>
        <Canvas
          shadows={isLite ? false : { type: THREE.PCFShadowMap }}
          dpr={dpr}
          frameloop={isPaused ? "demand" : "always"}
          gl={{ antialias: !isLite, powerPreference: "high-performance", stencil: false }}
          camera={{ position: [78, 38, 104], fov: 40, near: 1, far: 600 }}
          aria-label="Interactive 3D architectural model of Aurevia Residences Towers A and B"
        >
          <PerformanceMonitor onDecline={onDecline} />
          <Lights preset={lightingPreset} reducedMotion={reducedMotion} />
          <Site lightingPreset={lightingPreset} lite={isLite} />

        <Tower
          tower="A"
          positionX={-TOWER_OFFSET_X}
          selectedTower={zoomTarget?.tower ?? (mode === "explore" ? selectedTower : undefined)}
          selectedLevel={zoomTarget?.level ?? (mode === "explore" ? selectedLevel : undefined)}
          hoveredTarget={hoveredFloor}
          lightingPreset={lightingPreset}
          reducedMotion={reducedMotion}
          interactive={interactive}
          onSelectLevel={onSelectLevel}
          onHoverLevel={setHoveredFloor}
        />

        <Tower
          tower="B"
          positionX={TOWER_OFFSET_X}
          selectedTower={zoomTarget?.tower ?? (mode === "explore" ? selectedTower : undefined)}
          selectedLevel={zoomTarget?.level ?? (mode === "explore" ? selectedLevel : undefined)}
          hoveredTarget={hoveredFloor}
          lightingPreset={lightingPreset}
          reducedMotion={reducedMotion}
          interactive={interactive}
          onSelectLevel={onSelectLevel}
          onHoverLevel={setHoveredFloor}
        />

        <CameraRig
          mode={mode}
          selectedTower={selectedTower}
          selectedLevel={selectedLevel}
          zoomTarget={zoomTarget}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </WebGLErrorBoundary>
    </div>
  );
}
