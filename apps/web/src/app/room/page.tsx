"use client";

import dynamic from "next/dynamic";
import Nav from "@/components/ui/Nav";

const RoomScene3D = dynamic(() => import("@/components/three/RoomScene3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-ink font-mono text-xs uppercase tracking-[0.16em] text-brass">
      Loading 3D Room…
    </div>
  ),
});

export default function RoomPage() {
  return (
    <div className="relative h-screen w-full overflow-hidden bg-ink text-ivory">
      <Nav />
      <main className="h-full w-full pt-16">
        <RoomScene3D title="Residence Suite · 3D Living Room" />
      </main>
    </div>
  );
}
