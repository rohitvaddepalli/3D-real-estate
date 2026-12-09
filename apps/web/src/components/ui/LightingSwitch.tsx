"use client";

import { Moon, Sun, Sunset } from "lucide-react";
import { useExplorerStore, type LightingPreset } from "@/lib/store";

const OPTIONS: Array<{ id: LightingPreset; label: string; icon: typeof Sun }> = [
  { id: "day", label: "Day", icon: Sun },
  { id: "sunset", label: "Sunset", icon: Sunset },
  { id: "night", label: "Night", icon: Moon },
];

export default function LightingSwitch() {
  const lightingPreset = useExplorerStore((s) => s.lightingPreset);
  const setLightingPreset = useExplorerStore((s) => s.setLightingPreset);

  return (
    <div
      role="group"
      aria-label="Lighting preset"
      className="inline-flex rounded-[4px] border border-ivory/15 bg-surface/85 p-1 backdrop-blur-md"
    >
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = lightingPreset === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setLightingPreset(id)}
            aria-pressed={active}
            className={`inline-flex h-9 items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium transition ${
              active
                ? "bg-brass text-ink"
                : "text-muted hover:text-ivory"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
