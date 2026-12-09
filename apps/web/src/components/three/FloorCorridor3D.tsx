"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { getPlanRooms, type PlanRoom } from "@/lib/plans";
import { useScenePerformance } from "@/lib/useScenePerformance";
import { STATUS_META, type ApartmentUnit } from "@/lib/units";
import {
  WebGLErrorBoundary,
  isWebGLSupported,
} from "@/components/building/WebGLErrorBoundary";

const CORRIDOR_HALF_W = 1.65;
const UNIT_SCALE = 0.14;

interface DoorSlot {
  side: -1 | 1;
  zCenter: number;
}

const SLOTS: Record<ApartmentUnit["position"], DoorSlot> = {
  "01": { side: -1, zCenter: -3.4 },
  "02": { side: 1, zCenter: -3.4 },
  "03": { side: -1, zCenter: 3.4 },
  "04": { side: 1, zCenter: 3.4 },
};

function createUnitLabelTexture(unit: ApartmentUnit) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#141923";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = "#C8A96A";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);

  ctx.fillStyle = "#F3F5F8";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(unit.id, 128, 38);

  ctx.fillStyle = "#C8A96A";
  ctx.font = "600 18px sans-serif";
  ctx.fillText(unit.type.toUpperCase(), 128, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function MiniRoomBlock({ room }: { room: PlanRoom }) {
  const cx = (room.x + room.w / 2 - 25) * UNIT_SCALE;
  const cz = (room.y + room.h / 2 - 21.5) * UNIT_SCALE;
  const w = room.w * UNIT_SCALE;
  const d = room.h * UNIT_SCALE;

  const floorColor =
    room.kind === "balcony"
      ? "#6E533B"
      : room.kind === "bedroom" || room.kind === "study"
        ? "#A8835F"
        : room.kind === "bath" || room.kind === "kitchen"
          ? "#DDD7CC"
          : "#CFC7B9";

  return (
    <group position={[cx, 0, cz]}>

      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[w - 0.03, 0.04, d - 0.03]} />
        <meshStandardMaterial color={floorColor} roughness={0.65} />
      </mesh>

      {room.kind !== "balcony" && room.kind !== "passage" && (
        <>
          <mesh position={[-w / 2 + 0.03, 0.65, 0]} castShadow>
            <boxGeometry args={[0.06, 1.3, d * 0.72]} />
            <meshStandardMaterial color="#E6E0D5" roughness={0.8} />
          </mesh>
          <mesh position={[w / 2 - 0.03, 0.65, 0]} castShadow>
            <boxGeometry args={[0.06, 1.3, d * 0.72]} />
            <meshStandardMaterial color="#E6E0D5" roughness={0.8} />
          </mesh>
        </>
      )}

      {room.kind === "living" && (
        <group>
          <mesh position={[-w * 0.14, 0.16, d * 0.14]} castShadow>
            <boxGeometry args={[w * 0.45, 0.24, 0.52]} />
            <meshStandardMaterial color="#EBE5DA" roughness={0.9} />
          </mesh>
          <mesh position={[-w * 0.14, 0.16, -d * 0.1]} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.05, 16]} />
            <meshStandardMaterial color="#C8B9A6" roughness={0.4} />
          </mesh>
          <mesh position={[w * 0.22, 0.22, 0]} castShadow>
            <boxGeometry args={[0.75, 0.05, 0.48]} />
            <meshStandardMaterial color="#8B6544" roughness={0.5} />
          </mesh>
        </group>
      )}

      {room.kind === "kitchen" && (
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[w * 0.6, 0.52, 0.48]} />
          <meshStandardMaterial color="#EFECE6" roughness={0.3} />
        </mesh>
      )}

      {room.kind === "bedroom" && (
        <group>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[Math.min(w * 0.55, 1.05), 0.22, Math.min(d * 0.55, 1.2)]} />
            <meshStandardMaterial color="#F2EDE4" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.32, -Math.min(d * 0.27, 0.56)]} castShadow>
            <boxGeometry args={[Math.min(w * 0.6, 1.15), 0.46, 0.08]} />
            <meshStandardMaterial color="#C8B9A6" roughness={0.8} />
          </mesh>
        </group>
      )}

      {room.kind === "balcony" && (
        <mesh position={[0, 0.34, -d / 2 + 0.03]}>
          <boxGeometry args={[w, 0.6, 0.03]} />
          <meshStandardMaterial
            color="#8EB4D6"
            transparent
            opacity={0.35}
            roughness={0.1}
          />
        </mesh>
      )}
    </group>
  );
}

function ResidenceDoorAndUnit({
  unit,
  isSelected,
  isEntering,
  onHover,
  onClickDoor,
}: {
  unit: ApartmentUnit;
  isSelected: boolean;
  isEntering: boolean;
  onHover: (unitId: string) => void;
  onClickDoor: (unit: ApartmentUnit) => void;
}) {
  const slot = SLOTS[unit.position];
  const doorPivotRef = useRef<THREE.Group>(null);
  const rooms = useMemo(() => getPlanRooms(unit.type, unit.position), [unit.type, unit.position]);
  const plaqueTex = useMemo(() => createUnitLabelTexture(unit), [unit]);
  const statusColor = STATUS_META[unit.status].colorHex;

  useEffect(() => {
    return () => {
      plaqueTex?.dispose();
    };
  }, [plaqueTex]);

  useFrame((_, delta) => {
    if (!doorPivotRef.current) return;
    const targetAngle = isEntering ? slot.side * -1.35 : 0;
    doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
      doorPivotRef.current.rotation.y,
      targetAngle,
      Math.min(1, delta * 5.5)
    );
  });

  const unitCenterX = slot.side * (CORRIDOR_HALF_W + 3.65);

  return (
    <group>

      <group position={[unitCenterX, 0, slot.zCenter]}>

        <mesh position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[7.2, 0.1, 6.2]} />
          <meshStandardMaterial color="#212733" roughness={0.7} />
        </mesh>

        {rooms.map((room, idx) => (
          <MiniRoomBlock key={`${room.name}-${idx}`} room={room} />
        ))}
      </group>

      <group
        position={[slot.side * CORRIDOR_HALF_W, 0, slot.zCenter]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(unit.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          document.body.style.cursor = "auto";
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onClickDoor(unit);
        }}
      >

        <mesh position={[0, 1.15, -0.58]}>
          <boxGeometry args={[0.16, 2.3, 0.1]} />
          <meshStandardMaterial color="#1A1F28" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.15, 0.58]}>
          <boxGeometry args={[0.16, 2.3, 0.1]} />
          <meshStandardMaterial color="#1A1F28" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.32, 0]}>
          <boxGeometry args={[0.18, 0.12, 1.26]} />
          <meshStandardMaterial color="#1A1F28" metalness={0.7} roughness={0.35} />
        </mesh>

        <mesh position={[-slot.side * 0.08, 2.45, 0]}>
          <boxGeometry args={[0.04, 0.06, 1.1]} />
          <meshStandardMaterial
            color={statusColor}
            emissive={statusColor}
            emissiveIntensity={isSelected ? 2.2 : 0.7}
          />
        </mesh>

        <group ref={doorPivotRef} position={[0, 0, -0.52]}>
          <mesh position={[0, 1.12, 0.52]} castShadow>
            <boxGeometry args={[0.08, 2.24, 1.04]} />
            <meshStandardMaterial
              color={isSelected ? "#9E734E" : "#7A573B"}
              roughness={0.5}
              emissive={isSelected ? "#FF5A2C" : "#000000"}
              emissiveIntensity={isSelected ? 0.18 : 0}
            />
          </mesh>

          <mesh position={[-slot.side * 0.06, 1.05, 0.88]}>
            <boxGeometry args={[0.06, 0.04, 0.16]} />
            <meshStandardMaterial color="#D4AF6A" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>

        <mesh
          position={[-slot.side * 0.1, 1.62, 0.92]}
          rotation={[0, slot.side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
        >
          <planeGeometry args={[0.62, 0.24]} />
          <meshBasicMaterial map={plaqueTex ?? undefined} />
        </mesh>
      </group>
    </group>
  );
}

function CorridorCameraController({
  zoomProgress,
  yawOffset,
  enteringUnit,
  reducedMotion,
}: {
  zoomProgress: number;
  yawOffset: number;
  enteringUnit: ApartmentUnit | null;
  reducedMotion: boolean;
}) {
  const targetPos = useRef(new THREE.Vector3(0, 1.75, 9.2));
  const targetLook = useRef(new THREE.Vector3(0, 1.35, -1.5));
  const currentLook = useRef(new THREE.Vector3(0, 1.35, -1.5));

  useFrame(({ camera }, delta) => {
    const alpha = reducedMotion ? 1 : Math.min(1, delta * 5.2);

    if (enteringUnit) {
      const slot = SLOTS[enteringUnit.position];
      // Fly straight through the clicked doorway into the 3D apartment!
      targetPos.current.set(slot.side * (CORRIDOR_HALF_W + 2.2), 1.45, slot.zCenter);
      targetLook.current.set(slot.side * (CORRIDOR_HALF_W + 5.0), 1.15, slot.zCenter);
    } else {
      // As user zooms in (zoomProgress 0 -> 1), camera moves forward AND rises up!
      const y = THREE.MathUtils.lerp(1.75, 13.5, zoomProgress);
      const z = THREE.MathUtils.lerp(9.2, 6.2, zoomProgress);
      const x = Math.sin(yawOffset) * (1.2 + zoomProgress * 3.5);
      targetPos.current.set(x, y, z);

      const lookY = THREE.MathUtils.lerp(1.35, 0.1, zoomProgress);
      const lookZ = THREE.MathUtils.lerp(-2.2, -0.3, zoomProgress);
      const lookX = Math.sin(yawOffset) * 2.2;
      targetLook.current.set(lookX, lookY, lookZ);
    }

    camera.position.lerp(targetPos.current, alpha);
    currentLook.current.lerp(targetLook.current, alpha);
    camera.lookAt(currentLook.current);
  });

  return null;
}

function CorridorArchitecture({ zoomProgress }: { zoomProgress: number }) {
  // Fade corridor ceiling out smoothly as camera rises up on zoom-in
  const ceilingOpacity = Math.max(0, 1 - zoomProgress * 2.4);

  return (
    <group>

      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[CORRIDOR_HALF_W * 2, 0.1, 18]} />
        <meshStandardMaterial color="#191F2B" roughness={0.4} metalness={0.2} />
      </mesh>

      {[-1.15, 1.15].map((xPos, i) => (
        <mesh key={i} position={[xPos, 0.055, 0]}>
          <boxGeometry args={[0.04, 0.01, 17.5]} />
          <meshStandardMaterial color="#C8A96A" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {[-1, 1].map((side) => (
        <group key={side} position={[side * CORRIDOR_HALF_W, 0, 0]}>

          <mesh position={[0, 1.35, -6.5]} receiveShadow>
            <boxGeometry args={[0.14, 2.7, 5.0]} />
            <meshStandardMaterial color="#232A36" roughness={0.75} />
          </mesh>

          <mesh position={[0, 1.35, 0]} receiveShadow>
            <boxGeometry args={[0.14, 2.7, 5.5]} />
            <meshStandardMaterial color="#232A36" roughness={0.75} />
          </mesh>

          <mesh position={[0, 1.35, 6.5]} receiveShadow>
            <boxGeometry args={[0.14, 2.7, 5.0]} />
            <meshStandardMaterial color="#232A36" roughness={0.75} />
          </mesh>

          <mesh position={[0, 2.55, 0]}>
            <boxGeometry args={[0.14, 0.4, 18]} />
            <meshStandardMaterial color="#1B212C" roughness={0.7} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 1.35, -8.9]}>
        <boxGeometry args={[CORRIDOR_HALF_W * 2, 2.7, 0.2]} />
        <meshStandardMaterial color="#141923" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.2, -8.78]}>
        <boxGeometry args={[1.4, 2.2, 0.05]} />
        <meshStandardMaterial color="#2B3445" metalness={0.75} roughness={0.3} />
      </mesh>

      {ceilingOpacity > 0.02 && (
        <mesh position={[0, 2.75, 0]}>
          <boxGeometry args={[CORRIDOR_HALF_W * 2 + 0.2, 0.1, 18]} />
          <meshStandardMaterial
            color="#161C26"
            transparent
            opacity={ceilingOpacity}
            roughness={0.8}
          />
        </mesh>
      )}

      <mesh position={[0, 2.68, 0]}>
        <boxGeometry args={[0.24, 0.03, 16.5]} />
        <meshStandardMaterial
          color="#FFF1D6"
          emissive="#FFB978"
          emissiveIntensity={1.5}
        />
      </mesh>
    </group>
  );
}

export default function FloorCorridor3D({
  units,
  selectedUnitId,
  onSelectUnit,
  onEnterUnit,
}: {
  units: ApartmentUnit[];
  selectedUnitId: string;
  onSelectUnit: (unitId: string) => void;
  onEnterUnit: (unitId: string) => void;
}) {
  const [webglSupported] = useState(() => isWebGLSupported());
  const { containerRef, isLite, isPaused, dpr, onDecline } = useScenePerformance();
  const [zoomProgress, setZoomProgress] = useState(0);
  const [yawOffset, setYawOffset] = useState(0);
  const [enteringUnit, setEnteringUnit] = useState<ApartmentUnit | null>(null);
  const dragStartRef = useRef<{ x: number; yaw: number } | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const handleDoorClick = (unit: ApartmentUnit) => {
    if (enteringUnit) return;
    onSelectUnit(unit.id);
    setEnteringUnit(unit);
    window.setTimeout(() => {
      onEnterUnit(unit.id);
    }, reducedMotion ? 120 : 850);
  };

  if (!webglSupported) {
    return (
      <div className="flex h-[460px] w-full items-center justify-center rounded-[4px] bg-ink text-xs text-muted">
        3D corridor view is unavailable on this device.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-[460px] w-full overflow-hidden rounded-[4px] border border-ivory/15 bg-ink sm:h-[520px]"
      onWheel={(e) => {
        // Scroll up / zoom in moves the camera UP into the aerial 3D room view
        setZoomProgress((prev) =>
          Math.min(1, Math.max(0, prev - e.deltaY * 0.0012))
        );
      }}
      onPointerDown={(e) => {
        dragStartRef.current = { x: e.clientX, yaw: yawOffset };
      }}
      onPointerMove={(e) => {
        if (!dragStartRef.current) return;
        const dx = e.clientX - dragStartRef.current.x;
        setYawOffset(
          Math.max(-0.55, Math.min(0.55, dragStartRef.current.yaw - dx * 0.0025))
        );
      }}
      onPointerUp={() => {
        dragStartRef.current = null;
      }}
      onPointerLeave={() => {
        dragStartRef.current = null;
      }}
    >
      <WebGLErrorBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-ink text-xs text-muted">
            Unable to initialize 3D corridor scene.
          </div>
        }
      >
        <Canvas
          shadows={isLite ? false : { type: THREE.PCFShadowMap }}
          dpr={dpr}
          frameloop={isPaused ? "demand" : "always"}
          camera={{ position: [0, 1.75, 9.2], fov: 48, near: 0.1, far: 100 }}
          aria-label="3D corridor with residence doors and cutaway 3D apartments"
        >
          <PerformanceMonitor onDecline={onDecline} />
          <color attach="background" args={["#0A0E16"]} />
          <fog attach="fog" args={["#0A0E16", 14, 34]} />

          <ambientLight intensity={0.45} color="#DCE6F5" />
          <hemisphereLight args={["#FFE7C7", "#1A2230", 0.55]} />
          <directionalLight
            position={[6, 14, 6]}
            intensity={1.55}
            color="#FFF5E6"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[0, 2.4, 4]} color="#FFC88A" intensity={1.8} distance={14} />
          <pointLight position={[0, 2.4, -4]} color="#FFC88A" intensity={1.8} distance={14} />

          <CorridorArchitecture zoomProgress={zoomProgress} />

          {units.map((unit) => (
            <ResidenceDoorAndUnit
              key={unit.id}
              unit={unit}
              isSelected={unit.id === selectedUnitId}
              isEntering={enteringUnit?.id === unit.id}
              onHover={onSelectUnit}
              onClickDoor={handleDoorClick}
            />
          ))}

          <CorridorCameraController
            zoomProgress={zoomProgress}
            yawOffset={yawOffset}
            enteringUnit={enteringUnit}
            reducedMotion={reducedMotion}
          />
        </Canvas>
      </WebGLErrorBoundary>

      <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
        <div className="rounded-[4px] border border-ivory/15 bg-surface/90 px-3 py-1.5 text-xs text-ivory backdrop-blur-md">
          {enteringUnit ? (
            <span className="text-brass">Entering Residence {enteringUnit.id}…</span>
          ) : (
            <span>Click any door to enter · Scroll to zoom up</span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2 rounded-[4px] border border-ivory/15 bg-surface/90 px-3 py-1.5 text-xs text-ivory backdrop-blur-md">
          <span className="text-muted">Corridor</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={zoomProgress}
            onChange={(e) => setZoomProgress(Number(e.target.value))}
            aria-label="Zoom elevation between corridor and aerial floor view"
            className="h-1.5 w-24 accent-brass"
          />
          <span className="text-brass">Aerial</span>
        </div>
      </div>
    </div>
  );
}
