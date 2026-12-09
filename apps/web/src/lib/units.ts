export type TowerId = "A" | "B";

export type UnitStatus = "available" | "reserved" | "sold";

export type UnitType = "3 Bed Corner" | "2 Bed Classic" | "2 Bed Study";

export type UnitPosition = "01" | "02" | "03" | "04";

export interface ApartmentUnit {
  id: string;
  tower: TowerId;
  level: number;
  position: UnitPosition;
  type: UnitType;
  areaSqFt: number;
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  status: UnitStatus;
}

export const TOTAL_LEVELS = 20;
export const TOWERS: TowerId[] = ["A", "B"];
export const POSITIONS: UnitPosition[] = ["01", "02", "03", "04"];

export const PROJECT_INFO = {
  name: "Aurevia Residences",
  shortName: "AUREVIA",
  tagline: "Live above the ordinary.",
  disclaimer: "Illustrative project. Images and plans are fictional.",
} as const;

export const STATUS_META: Record<
  UnitStatus,
  { label: string; colorHex: string; badgeClass: string; dotClass: string }
> = {
  available: {
    label: "Available",
    colorHex: "#4ADE80",
    badgeClass: "border-available/40 bg-available/15 text-available",
    dotClass: "bg-available",
  },
  reserved: {
    label: "Reserved",
    colorHex: "#FF8A3D",
    badgeClass: "border-reserved/40 bg-reserved/15 text-reserved",
    dotClass: "bg-reserved",
  },
  sold: {
    label: "Sold",
    colorHex: "#64748B",
    badgeClass: "border-sold/40 bg-sold/20 text-sold",
    dotClass: "bg-sold",
  },
};

const POSITION_SPECS: Record<
  UnitPosition,
  { type: UnitType; areaSqFt: number; bedrooms: number; bathrooms: number; balconies: number }
> = {
  "01": { type: "3 Bed Corner", areaSqFt: 2150, bedrooms: 3, bathrooms: 3, balconies: 2 },
  "02": { type: "2 Bed Classic", areaSqFt: 1380, bedrooms: 2, bathrooms: 2, balconies: 1 },
  "03": { type: "2 Bed Study", areaSqFt: 1520, bedrooms: 2, bathrooms: 2, balconies: 1 },
  "04": { type: "3 Bed Corner", areaSqFt: 2150, bedrooms: 3, bathrooms: 3, balconies: 2 },
};

export function deriveUnitStatus(unitId: string): UnitStatus {
  let hash = 0;
  for (let i = 0; i < unitId.length; i++) {
    hash = (hash * 31 + unitId.charCodeAt(i)) >>> 0;
  }
  const mod = hash % 10;
  if (mod < 5) return "available";
  if (mod < 8) return "reserved";
  return "sold";
}

export function buildUnitId(tower: TowerId, level: number, position: UnitPosition): string {
  const lvl = level.toString().padStart(2, "0");
  return `${tower}-${lvl}${position}`;
}

export function parseTowerParam(raw: string | undefined | null): TowerId {
  return raw?.toUpperCase() === "B" ? "B" : "A";
}

export function parseLevelParam(raw: string | number | undefined | null): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= TOTAL_LEVELS) {
    return num;
  }
  return 10;
}

export const ALL_UNITS: ApartmentUnit[] = [];

for (const tower of TOWERS) {
  for (let level = 1; level <= TOTAL_LEVELS; level++) {
    for (const position of POSITIONS) {
      const id = buildUnitId(tower, level, position);
      const spec = POSITION_SPECS[position];
      ALL_UNITS.push({
        id,
        tower,
        level,
        position,
        type: spec.type,
        areaSqFt: spec.areaSqFt,
        bedrooms: spec.bedrooms,
        bathrooms: spec.bathrooms,
        balconies: spec.balconies,
        status: deriveUnitStatus(id),
      });
    }
  }
}

export function getUnitsForFloor(tower: TowerId, level: number): ApartmentUnit[] {
  return ALL_UNITS.filter((u) => u.tower === tower && u.level === level);
}

export function getUnitById(id: string | undefined | null): ApartmentUnit | null {
  if (!id) return null;
  const normalized = id.trim().toUpperCase();
  return ALL_UNITS.find((u) => u.id === normalized) ?? null;
}
