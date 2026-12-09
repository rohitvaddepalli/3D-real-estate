import type { UnitPosition, UnitType } from "./units";

export interface PlanRoom {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "living" | "kitchen" | "bedroom" | "bath" | "balcony" | "passage" | "study";
}

const CORNER_3BED_ROOMS: PlanRoom[] = [
  { name: "Living Balcony", x: 0, y: 0, w: 28, h: 8, kind: "balcony" },
  { name: "Master Balcony", x: 28, y: 0, w: 22, h: 8, kind: "balcony" },
  { name: "Living + Dining", x: 0, y: 8, w: 28, h: 18, kind: "living" },
  { name: "Master Bedroom", x: 28, y: 8, w: 14, h: 18, kind: "bedroom" },
  { name: "Master Bath", x: 42, y: 8, w: 8, h: 18, kind: "bath" },
  { name: "Foyer & Passage", x: 0, y: 26, w: 50, h: 5, kind: "passage" },
  { name: "Kitchen", x: 0, y: 31, w: 12, h: 12, kind: "kitchen" },
  { name: "Bedroom 2", x: 12, y: 31, w: 13, h: 12, kind: "bedroom" },
  { name: "Bath 2", x: 25, y: 31, w: 6, h: 12, kind: "bath" },
  { name: "Bedroom 3", x: 31, y: 31, w: 13, h: 12, kind: "bedroom" },
  { name: "Bath 3", x: 44, y: 31, w: 6, h: 12, kind: "bath" },
];

const CLASSIC_2BED_ROOMS: PlanRoom[] = [
  { name: "Balcony", x: 2, y: 4, w: 26, h: 6, kind: "balcony" },
  { name: "Living + Dining", x: 2, y: 10, w: 26, h: 14, kind: "living" },
  { name: "Master Bedroom", x: 28, y: 4, w: 14, h: 15, kind: "bedroom" },
  { name: "Master Bath", x: 42, y: 4, w: 6, h: 15, kind: "bath" },
  { name: "Foyer & Passage", x: 2, y: 24, w: 26, h: 4, kind: "passage" },
  { name: "Kitchen", x: 2, y: 28, w: 12, h: 9, kind: "kitchen" },
  { name: "Bedroom 2", x: 28, y: 19, w: 14, h: 18, kind: "bedroom" },
  { name: "Bath 2", x: 42, y: 19, w: 6, h: 18, kind: "bath" },
  { name: "Utility", x: 14, y: 28, w: 14, h: 9, kind: "passage" },
];

const STUDY_2BED_ROOMS: PlanRoom[] = [
  { name: "Balcony", x: 5, y: 2, w: 24, h: 6, kind: "balcony" },
  { name: "Living + Dining", x: 5, y: 8, w: 24, h: 16, kind: "living" },
  { name: "Master Bedroom", x: 29, y: 2, w: 16, h: 15, kind: "bedroom" },
  { name: "Master Bath", x: 29, y: 17, w: 16, h: 7, kind: "bath" },
  { name: "Foyer & Passage", x: 5, y: 24, w: 40, h: 4, kind: "passage" },
  { name: "Kitchen", x: 5, y: 28, w: 12, h: 12, kind: "kitchen" },
  { name: "Study", x: 17, y: 28, w: 10, h: 12, kind: "study" },
  { name: "Bedroom 2", x: 27, y: 28, w: 12, h: 12, kind: "bedroom" },
  { name: "Bath 2", x: 39, y: 28, w: 6, h: 12, kind: "bath" },
];

export function getPlanRooms(type: UnitType, position: UnitPosition): PlanRoom[] {
  const base =
    type === "3 Bed Corner"
      ? CORNER_3BED_ROOMS
      : type === "2 Bed Classic"
        ? CLASSIC_2BED_ROOMS
        : STUDY_2BED_ROOMS;

  if (position === "04") {
    return base.map((room) => ({
      ...room,
      x: 50 - (room.x + room.w),
    }));
  }
  return base;
}

export interface TourRoomSpec {
  id: "living" | "bedroom";
  label: string;
  subtitle: string;
  panoramaUrl: string;
  attribution: string;
}

export const TOUR_ROOMS: TourRoomSpec[] = [
  {
    id: "living",
    label: "Living + Kitchen",
    subtitle: "Warm limestone, white oak cabinetry, brass mullions, and terrace glazing.",
    panoramaUrl: "/pano/living.jpg",
    attribution: "Procedural 2:1 equirectangular interior render (CC0 / Project Asset).",
  },
  {
    id: "bedroom",
    label: "Master Bedroom",
    subtitle: "Warm neutral palette, bespoke oak joinery, and private balcony access.",
    panoramaUrl: "/pano/bedroom.jpg",
    attribution: "Procedural 2:1 equirectangular interior render (CC0 / Project Asset).",
  },
];
