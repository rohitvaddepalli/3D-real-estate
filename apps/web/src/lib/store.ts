import { create } from "zustand";
import type { TowerId } from "./units";

export type LightingPreset = "day" | "sunset" | "night";

interface ExplorerUIState {
  hoveredFloor: { tower: TowerId; level: number } | null;
  hoveredUnitId: string | null;
  lightingPreset: LightingPreset;
  setHoveredFloor: (target: { tower: TowerId; level: number } | null) => void;
  setHoveredUnitId: (unitId: string | null) => void;
  setLightingPreset: (preset: LightingPreset) => void;
}

export const useExplorerStore = create<ExplorerUIState>((set) => ({
  hoveredFloor: null,
  hoveredUnitId: null,
  lightingPreset: "sunset",
  setHoveredFloor: (hoveredFloor) => set({ hoveredFloor }),
  setHoveredUnitId: (hoveredUnitId) => set({ hoveredUnitId }),
  setLightingPreset: (lightingPreset) => set({ lightingPreset }),
}));
