import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getUnitsForFloor, TOTAL_LEVELS, type TowerId } from "@/lib/units";
import FloorPlateClient from "./FloorPlateClient";

async function FloorContent({
  params,
}: {
  params: Promise<{ tower: string; level: string }>;
}) {
  const { tower: rawTower, level: rawLevel } = await params;
  const tower = rawTower.toUpperCase();
  const level = Number(rawLevel);

  if (
    (tower !== "A" && tower !== "B") ||
    !Number.isInteger(level) ||
    level < 1 ||
    level > TOTAL_LEVELS
  ) {
    notFound();
  }

  const units = getUnitsForFloor(tower as TowerId, level);
  return <FloorPlateClient tower={tower as TowerId} level={level} units={units} />;
}

export default function FloorPage({
  params,
}: {
  params: Promise<{ tower: string; level: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-ink font-mono text-xs uppercase tracking-[0.16em] text-brass">
          Loading floor…
        </div>
      }
    >
      <FloorContent params={params} />
    </Suspense>
  );
}
