"use client";

import { useEffect, useRef } from "react";
import { CameraControls } from "@react-three/drei";
import type { TowerId } from "@/lib/units";
import { FLOOR_HEIGHT, TOWER_OFFSET_X } from "./Tower";

interface CameraRigProps {
  mode: "hero" | "explore";
  selectedTower: TowerId;
  selectedLevel: number;
  zoomTarget?: { tower: TowerId; level: number } | null;
  reducedMotion: boolean;
}

export default function CameraRig({
  mode,
  selectedTower,
  selectedLevel,
  zoomTarget,
  reducedMotion,
}: CameraRigProps) {
  const controlsRef = useRef<CameraControls>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const smooth = !reducedMotion;

    if (zoomTarget) {
      controls.smoothTime = 0.55;
      const towerX = zoomTarget.tower === "A" ? -TOWER_OFFSET_X : TOWER_OFFSET_X;
      const y = (zoomTarget.level - 0.5) * FLOOR_HEIGHT + 1.3;
      controls.setLookAt(towerX + 34, y + 4.5, 36, towerX, y, 0, smooth);
      return;
    }

    controls.smoothTime = 0.45;
    if (mode === "hero") {
      controls.setLookAt(78, 38, 104, 0, 24, 0, smooth);
      return;
    }

    const towerX = selectedTower === "A" ? -TOWER_OFFSET_X : TOWER_OFFSET_X;
    const y = (selectedLevel - 0.5) * FLOOR_HEIGHT + 1.3;
    controls.setLookAt(towerX + 45, y + 8, 50, towerX, y, 0, smooth);
  }, [mode, selectedTower, selectedLevel, zoomTarget, reducedMotion]);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      smoothTime={0.45}
      minDistance={28}
      maxDistance={165}
      minPolarAngle={0.2}
      maxPolarAngle={1.5}
      dollyToCursor={false}
    />
  );
}
