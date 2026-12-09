"use client";

import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { getPlanRooms, type PlanRoom } from "@/lib/plans";
import { useExplorerStore, type LightingPreset } from "@/lib/store";
import { useScenePerformance } from "@/lib/useScenePerformance";
import type { UnitPosition, UnitType } from "@/lib/units";
import Lights from "./Lights";
import {
  WebGLErrorBoundary,
  isWebGLSupported,
} from "@/components/building/WebGLErrorBoundary";

export type ApartmentFocusZone = "residence" | "living" | "bedroom";

const PLAN_SCALE = 0.24;
const GRID_W = 50;
const GRID_H = 43;

function roomToWorld(room: PlanRoom) {
  return {
    cx: (room.x + room.w / 2 - GRID_W / 2) * PLAN_SCALE,
    cz: (room.y + room.h / 2 - GRID_H / 2) * PLAN_SCALE,
    w: room.w * PLAN_SCALE,
    d: room.h * PLAN_SCALE,
  };
}

function useHouseTextures() {
  return useMemo(() => {
    if (typeof document === "undefined") {
      return { wood: null, stone: null, marble: null, rug: null };
    }

    const woodCanvas = document.createElement("canvas");
    woodCanvas.width = 256;
    woodCanvas.height = 256;
    const wCtx = woodCanvas.getContext("2d");
    if (wCtx) {
      wCtx.fillStyle = "#9A7452";
      wCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 80; i++) {
        wCtx.fillStyle =
          i % 2 === 0 ? "rgba(62,40,22,0.14)" : "rgba(220,185,145,0.1)";
        wCtx.fillRect(0, (i * 256) / 80, 256, 2);
      }
      for (let p = 0; p < 4; p++) {
        wCtx.fillStyle = "rgba(45,28,16,0.2)";
        wCtx.fillRect(0, p * 64, 256, 1.5);
      }
    }
    const wood = new THREE.CanvasTexture(woodCanvas);
    wood.colorSpace = THREE.SRGBColorSpace;
    wood.wrapS = THREE.RepeatWrapping;
    wood.wrapT = THREE.RepeatWrapping;
    wood.repeat.set(2, 2);

    const stoneCanvas = document.createElement("canvas");
    stoneCanvas.width = 256;
    stoneCanvas.height = 256;
    const sCtx = stoneCanvas.getContext("2d");
    if (sCtx) {
      sCtx.fillStyle = "#DDD6CA";
      sCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 24; i++) {
        sCtx.fillStyle =
          i % 2 === 0 ? "rgba(180,168,150,0.2)" : "rgba(245,240,232,0.2)";
        sCtx.fillRect(0, (i * 256) / 24, 256, 4);
      }
      sCtx.strokeStyle = "rgba(130,120,108,0.2)";
      sCtx.lineWidth = 1.5;
      for (let g = 0; g <= 256; g += 64) {
        sCtx.beginPath();
        sCtx.moveTo(g, 0);
        sCtx.lineTo(g, 256);
        sCtx.stroke();
        sCtx.beginPath();
        sCtx.moveTo(0, g);
        sCtx.lineTo(256, g);
        sCtx.stroke();
      }
    }
    const stone = new THREE.CanvasTexture(stoneCanvas);
    stone.colorSpace = THREE.SRGBColorSpace;
    stone.wrapS = THREE.RepeatWrapping;
    stone.wrapT = THREE.RepeatWrapping;
    stone.repeat.set(2, 2);

    const marbleCanvas = document.createElement("canvas");
    marbleCanvas.width = 256;
    marbleCanvas.height = 256;
    const mCtx = marbleCanvas.getContext("2d");
    if (mCtx) {
      mCtx.fillStyle = "#F2EFE9";
      mCtx.fillRect(0, 0, 256, 256);
      mCtx.strokeStyle = "rgba(165,152,135,0.35)";
      mCtx.lineWidth = 2;
      for (let v = 0; v < 6; v++) {
        mCtx.beginPath();
        mCtx.moveTo(0, v * 44);
        mCtx.bezierCurveTo(80, v * 44 + 18, 160, v * 44 - 18, 256, v * 44 + 10);
        mCtx.stroke();
      }
    }
    const marble = new THREE.CanvasTexture(marbleCanvas);
    marble.colorSpace = THREE.SRGBColorSpace;

    const rugCanvas = document.createElement("canvas");
    rugCanvas.width = 128;
    rugCanvas.height = 128;
    const rCtx = rugCanvas.getContext("2d");
    if (rCtx) {
      rCtx.fillStyle = "#CFC6B8";
      rCtx.fillRect(0, 0, 128, 128);
      rCtx.strokeStyle = "rgba(120,104,88,0.32)";
      rCtx.lineWidth = 4;
      rCtx.strokeRect(8, 8, 112, 112);
    }
    const rug = new THREE.CanvasTexture(rugCanvas);
    rug.colorSpace = THREE.SRGBColorSpace;

    return { wood, stone, marble, rug };
  }, []);
}

function NaturalEnvironment({ preset }: { preset: LightingPreset }) {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const crownsRef = useRef<THREE.InstancedMesh>(null);

  const treeCoords = useMemo(
    () => [
      [-15, -12, 1.15],
      [-18, -3, 1.3],
      [-14, 9, 1.05],
      [-8, 15, 1.2],
      [6, 16, 1.1],
      [15, 11, 1.25],
      [18, -2, 1.15],
      [14, -13, 1.3],
      [2, -16, 1.05],
      [-9, -15, 1.2],
      [-22, 5, 1.35],
      [22, 6, 1.25],
    ],
    []
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (trunksRef.current && crownsRef.current) {
      treeCoords.forEach(([x, z, s], idx) => {
        dummy.position.set(x, -1.2 * s + 0.1, z);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunksRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, 0.9 * s, z);
        dummy.scale.set(s, s * 1.1, s);
        dummy.updateMatrix();
        crownsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      trunksRef.current.instanceMatrix.needsUpdate = true;
      crownsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treeCoords]);

  const grassColor =
    preset === "night" ? "#15241B" : preset === "sunset" ? "#2E4730" : "#3E6B42";

  return (
    <group position={[0, -0.4, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]} receiveShadow>
        <circleGeometry args={[95, 48]} />
        <meshStandardMaterial color={grassColor} roughness={0.95} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.56, 9.5]}>
        <planeGeometry args={[16, 5.2]} />
        <meshStandardMaterial
          color={preset === "night" ? "#102338" : "#2D6A8A"}
          roughness={0.08}
          metalness={0.75}
        />
      </mesh>

      <mesh position={[0, -1.55, 0]} receiveShadow>
        <boxGeometry args={[16, 0.12, 13.5]} />
        <meshStandardMaterial color="#8E877B" roughness={0.85} />
      </mesh>

      <instancedMesh
        ref={trunksRef}
        args={[undefined, undefined, treeCoords.length]}
        castShadow
      >
        <cylinderGeometry args={[0.16, 0.24, 2.2, 8]} />
        <meshStandardMaterial color="#5A4230" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={crownsRef}
        args={[undefined, undefined, treeCoords.length]}
        castShadow
      >
        <dodecahedronGeometry args={[1.45, 1]} />
        <meshStandardMaterial
          color={preset === "night" ? "#1E3826" : "#446F44"}
          roughness={0.85}
        />
      </instancedMesh>
    </group>
  );
}

function createRoomLabelTexture(label: string) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, 320, 80);

  ctx.fillStyle = "rgba(15, 20, 29, 0.88)";
  ctx.beginPath();
  ctx.roundRect(8, 12, 304, 56, 12);
  ctx.fill();

  ctx.strokeStyle = "#FF5A2C";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#F3F5F8";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label.toUpperCase(), 160, 41);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function RoomLabel({ label, height = 2.25 }: { label: string; height?: number }) {
  const tex = useMemo(() => createRoomLabelTexture(label), [label]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  if (!tex) return null;

  return (
    <group>

      <mesh position={[0, height / 2 + 0.15, 0]}>
        <cylinderGeometry args={[0.012, 0.012, height - 0.5, 6]} />
        <meshBasicMaterial color="#FF5A2C" transparent opacity={0.55} />
      </mesh>
      <sprite position={[0, height, 0]} scale={[1.85, 0.46, 1]}>
        <spriteMaterial map={tex} transparent depthTest={false} />
      </sprite>
    </group>
  );
}

function RoomModule({
  room,
  warmGlow,
  textures,
}: {
  room: PlanRoom;
  warmGlow: number;
  textures: ReturnType<typeof useHouseTextures>;
}) {
  const { cx, cz, w, d } = roomToWorld(room);
  const wallH = 1.75;
  const wallT = 0.1;

  const isBalcony = room.kind === "balcony";
  const isWood = room.kind === "bedroom" || room.kind === "study";
  const isMarble = room.kind === "bath" || room.kind === "kitchen";

  return (
    <group position={[cx, 0, cz]}>

      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[w - 0.04, 0.04, d - 0.04]} />
        <meshStandardMaterial
          map={
            isBalcony || isWood
              ? (textures.wood ?? undefined)
              : isMarble
                ? (textures.marble ?? undefined)
                : (textures.stone ?? undefined)
          }
          color={isBalcony ? "#7A5B40" : isWood ? "#B8926C" : "#E2DBD0"}
          roughness={isBalcony ? 0.72 : 0.45}
        />
      </mesh>

      {isBalcony ? (
        <>
          <mesh position={[0, 0.48, -d / 2 + 0.04]}>
            <boxGeometry args={[w, 0.9, 0.04]} />
            <meshStandardMaterial
              color="#8EB4D6"
              transparent
              opacity={0.34}
              roughness={0.1}
              metalness={0.5}
            />
          </mesh>
          <mesh position={[0, 0.94, -d / 2 + 0.04]}>
            <boxGeometry args={[w, 0.05, 0.07]} />
            <meshStandardMaterial color="#232A34" metalness={0.8} roughness={0.3} />
          </mesh>

          <mesh position={[-w / 2 + 0.04, 0.48, 0]}>
            <boxGeometry args={[0.04, 0.9, d]} />
            <meshStandardMaterial
              color="#8EB4D6"
              transparent
              opacity={0.3}
              roughness={0.1}
              metalness={0.5}
            />
          </mesh>
          <mesh position={[w / 2 - 0.04, 0.48, 0]}>
            <boxGeometry args={[0.04, 0.9, d]} />
            <meshStandardMaterial
              color="#8EB4D6"
              transparent
              opacity={0.3}
              roughness={0.1}
              metalness={0.5}
            />
          </mesh>

          <group position={[-w * 0.3, 0.03, 0]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.16, 0.4, 14]} />
              <meshStandardMaterial color="#36393F" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.62, 0]} castShadow>
              <dodecahedronGeometry args={[0.38, 1]} />
              <meshStandardMaterial color="#4A6B4A" roughness={0.82} />
            </mesh>
          </group>
        </>
      ) : (
        <>
          {room.kind !== "passage" && (
            <>

              <mesh position={[-w / 2 + wallT / 2, wallH / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[wallT, wallH, d]} />
                <meshStandardMaterial color="#ECE6DC" roughness={0.78} />
              </mesh>
              <mesh position={[w / 2 - wallT / 2, wallH / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[wallT, wallH, d]} />
                <meshStandardMaterial color="#ECE6DC" roughness={0.78} />
              </mesh>

              <mesh position={[0, wallH / 2, -d / 2 + wallT / 2]} castShadow receiveShadow>
                <boxGeometry args={[w, wallH, wallT]} />
                <meshStandardMaterial color="#E5DED2" roughness={0.78} />
              </mesh>

              <mesh position={[-w * 0.31, wallH / 2, d / 2 - wallT / 2]} castShadow receiveShadow>
                <boxGeometry args={[w * 0.38, wallH, wallT]} />
                <meshStandardMaterial color="#E5DED2" roughness={0.78} />
              </mesh>
              <mesh position={[w * 0.31, wallH / 2, d / 2 - wallT / 2]} castShadow receiveShadow>
                <boxGeometry args={[w * 0.38, wallH, wallT]} />
                <meshStandardMaterial color="#E5DED2" roughness={0.78} />
              </mesh>

              <mesh position={[0, 0.06, -d / 2 + wallT + 0.01]}>
                <boxGeometry args={[w - wallT * 2, 0.08, 0.02]} />
                <meshStandardMaterial color="#B99256" metalness={0.6} roughness={0.35} />
              </mesh>
            </>
          )}
        </>
      )}

      {room.kind === "living" && (
        <group>
          <mesh position={[0, 0.035, 0]} receiveShadow>
            <boxGeometry args={[w * 0.68, 0.02, d * 0.64]} />
            <meshStandardMaterial map={textures.rug ?? undefined} roughness={0.95} />
          </mesh>

          <mesh position={[-w * 0.14, 0.22, d * 0.14]} castShadow receiveShadow>
            <boxGeometry args={[w * 0.46, 0.3, 0.82]} />
            <meshStandardMaterial color="#EBE5DA" roughness={0.9} />
          </mesh>
          <mesh position={[-w * 0.14, 0.45, d * 0.14 + 0.34]} castShadow>
            <boxGeometry args={[w * 0.46, 0.38, 0.16]} />
            <meshStandardMaterial color="#E2DBD0" roughness={0.9} />
          </mesh>

          <mesh position={[-w * 0.14, 0.25, -d * 0.1]} castShadow>
            <cylinderGeometry args={[0.48, 0.48, 0.05, 24]} />
            <meshStandardMaterial color="#E8E1D5" roughness={0.35} />
          </mesh>

          <group position={[w * 0.24, 0.03, 0]}>
            <mesh position={[0, 0.36, 0]} castShadow>
              <boxGeometry args={[1.35, 0.06, 0.82]} />
              <meshStandardMaterial map={textures.wood ?? undefined} color="#8B6544" />
            </mesh>
            {[-0.38, 0.38].map((ox, i) => (
              <group key={i}>
                <mesh position={[ox, 0.2, -0.52]} castShadow>
                  <boxGeometry args={[0.32, 0.4, 0.32]} />
                  <meshStandardMaterial color="#6D4D33" roughness={0.65} />
                </mesh>
                <mesh position={[ox, 0.2, 0.52]} castShadow>
                  <boxGeometry args={[0.32, 0.4, 0.32]} />
                  <meshStandardMaterial color="#6D4D33" roughness={0.65} />
                </mesh>
              </group>
            ))}
          </group>
          <pointLight
            position={[0, 1.8, 0]}
            color="#FFD296"
            intensity={warmGlow * 0.85}
            distance={6}
            decay={2}
          />
        </group>
      )}

      {room.kind === "kitchen" && (
        <group>

          <mesh position={[0, 0.45, 0.1]} castShadow receiveShadow>
            <boxGeometry args={[w * 0.65, 0.88, 0.78]} />
            <meshStandardMaterial map={textures.marble ?? undefined} roughness={0.25} />
          </mesh>

          <mesh position={[0, 0.78, d / 2 - 0.34]} castShadow>
            <boxGeometry args={[w * 0.85, 1.5, 0.52]} />
            <meshStandardMaterial map={textures.wood ?? undefined} color="#A37C58" />
          </mesh>

          {[-0.35, 0.35].map((ox, i) => (
            <mesh key={i} position={[ox, 1.65, 0.1]}>
              <sphereGeometry args={[0.09, 14, 14]} />
              <meshStandardMaterial
                color="#FFF2DC"
                emissive="#FFC47D"
                emissiveIntensity={warmGlow}
              />
            </mesh>
          ))}
        </group>
      )}

      {room.kind === "bedroom" && (
        <group>
          <mesh position={[0, 0.03, 0]} receiveShadow>
            <boxGeometry args={[w * 0.7, 0.02, d * 0.65]} />
            <meshStandardMaterial map={textures.rug ?? undefined} roughness={0.95} />
          </mesh>

          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[Math.min(w * 0.58, 1.75), 0.24, Math.min(d * 0.56, 2.0)]} />
            <meshStandardMaterial color="#5E432D" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.33, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[Math.min(w * 0.54, 1.66), 0.2, Math.min(d * 0.52, 1.88)]} />
            <meshStandardMaterial color="#F2EDE4" roughness={0.9} />
          </mesh>

          <mesh position={[0, 0.6, -Math.min(d * 0.28, 0.98)]} castShadow>
            <boxGeometry args={[Math.min(w * 0.64, 1.95), 0.85, 0.12]} />
            <meshStandardMaterial color="#D4C9B8" roughness={0.85} />
          </mesh>

          <mesh position={[Math.min(w * 0.38, 1.08), 0.42, -Math.min(d * 0.24, 0.85)]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, 0.18, 12]} />
            <meshStandardMaterial
              color="#F5EDE0"
              emissive="#FFBA70"
              emissiveIntensity={warmGlow}
            />
          </mesh>
        </group>
      )}

      {room.kind === "bath" && (
        <group>
          <mesh position={[0, 0.4, -d * 0.22]} castShadow>
            <boxGeometry args={[w * 0.72, 0.78, 0.48]} />
            <meshStandardMaterial map={textures.marble ?? undefined} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.85, d * 0.2]}>
            <boxGeometry args={[w * 0.7, 1.6, 0.04]} />
            <meshStandardMaterial
              color="#9BC0DC"
              transparent
              opacity={0.32}
              roughness={0.08}
            />
          </mesh>
        </group>
      )}

      {room.kind === "study" && (
        <group>
          <mesh position={[0, 0.38, -d * 0.18]} castShadow>
            <boxGeometry args={[w * 0.68, 0.06, 0.65]} />
            <meshStandardMaterial map={textures.wood ?? undefined} color="#7E5B3E" />
          </mesh>
          <mesh position={[0, 0.24, d * 0.16]} castShadow>
            <boxGeometry args={[0.48, 0.48, 0.48]} />
            <meshStandardMaterial color="#9E623C" roughness={0.6} />
          </mesh>
        </group>
      )}

      <RoomLabel label={room.name} height={room.kind === "balcony" ? 1.55 : 2.3} />
    </group>
  );
}

function CutawayResidence({
  rooms,
  preset,
}: {
  rooms: PlanRoom[];
  preset: LightingPreset;
}) {
  const textures = useHouseTextures();

  useEffect(() => {
    return () => {
      textures.wood?.dispose();
      textures.stone?.dispose();
      textures.marble?.dispose();
      textures.rug?.dispose();
    };
  }, [textures]);

  const warmGlow = preset === "day" ? 0.35 : preset === "sunset" ? 1.1 : 1.55;

  return (
    <group position={[0, 0, 0]}>

      <ambientLight
        color={preset === "sunset" ? "#FFD2AD" : preset === "night" ? "#3B527A" : "#FFF8EE"}
        intensity={preset === "sunset" ? 0.65 : preset === "night" ? 0.35 : 0.45}
      />
      <pointLight
        position={[0, 6.2, 0]}
        color={preset === "sunset" ? "#FFC288" : "#FFF0DB"}
        intensity={preset === "day" ? 1.5 : preset === "sunset" ? 3.4 : 2.6}
        distance={28}
        decay={1.2}
      />
      {preset === "sunset" && (
        <>

          <directionalLight
            position={[18, 10, 14]}
            color="#FF9E5E"
            intensity={1.6}
          />
          <pointLight
            position={[-3.2, 2.6, 1.5]}
            color="#FFB470"
            intensity={2.2}
            distance={12}
            decay={1.5}
          />
          <pointLight
            position={[3.4, 2.6, -1.5]}
            color="#FFB470"
            intensity={2.2}
            distance={12}
            decay={1.5}
          />
        </>
      )}

      <mesh position={[0, -0.15, 0]} receiveShadow castShadow>
        <boxGeometry args={[12.4, 0.3, 10.8]} />
        <meshStandardMaterial color="#D4CEC3" roughness={0.55} />
      </mesh>

      {rooms.map((room, idx) => (
        <RoomModule
          key={`${room.name}-${idx}`}
          room={room}
          warmGlow={warmGlow}
          textures={textures}
        />
      ))}
    </group>
  );
}

function OrbitRig({
  targetPos,
  distance,
  scrollAzimuthRef,
  reducedMotion,
}: {
  targetPos: [number, number, number];
  distance: number;
  scrollAzimuthRef?: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const lastScrollRef = useRef(0);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.set(...targetPos);
    controls.update();
  }, [targetPos]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const scrollAngle = scrollAzimuthRef?.current ?? 0;
    const diff = scrollAngle - lastScrollRef.current;
    if (Math.abs(diff) > 0.0001) {
      const offset = controls.object.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), diff);
      controls.object.position.copy(controls.target).add(offset);
      lastScrollRef.current = scrollAngle;
    }

    const currentDist = controls.object.position.distanceTo(controls.target);
    if (Math.abs(currentDist - distance) > 0.15) {
      const dir = controls.object.position
        .clone()
        .sub(controls.target)
        .normalize();
      const nextDist = THREE.MathUtils.lerp(
        currentDist,
        distance,
        Math.min(1, delta * 3.5)
      );
      controls.object.position.copy(controls.target).addScaledVector(dir, nextDist);
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableZoom={false}
      minDistance={7}
      maxDistance={26}
      minPolarAngle={0.35}
      maxPolarAngle={1.38}
      autoRotate={!reducedMotion}
      autoRotateSpeed={0.85}
      enableDamping
      dampingFactor={0.07}
    />
  );
}

export default function Apartment3DScene({
  unitType = "3 Bed Corner",
  position = "01",
  focusZone = "residence",
  scrollAzimuthRef,
  onReady,
}: {
  unitType?: UnitType;
  position?: UnitPosition;
  focusZone?: ApartmentFocusZone;
  scrollAzimuthRef?: MutableRefObject<number>;
  onReady?: () => void;
}) {
  const [webglSupported] = useState(() => isWebGLSupported());
  const lightingPreset = useExplorerStore((s) => s.lightingPreset);
  const { containerRef, isLite, isPaused, dpr, onDecline } = useScenePerformance();
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  const rooms = useMemo(() => getPlanRooms(unitType, position), [unitType, position]);

  const { targetPos, distance } = useMemo(() => {
    if (focusZone === "living") {
      const livingRoom = rooms.find((r) => r.kind === "living");
      if (livingRoom) {
        const { cx, cz } = roomToWorld(livingRoom);
        return { targetPos: [cx, 0.8, cz] as [number, number, number], distance: 10.8 };
      }
    }
    if (focusZone === "bedroom") {
      const master = rooms.find((r) => r.kind === "bedroom");
      if (master) {
        const { cx, cz } = roomToWorld(master);
        return { targetPos: [cx, 0.8, cz] as [number, number, number], distance: 10.2 };
      }
    }
    return { targetPos: [0, 0.8, 0] as [number, number, number], distance: 15.8 };
  }, [focusZone, rooms]);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!webglSupported) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-ink text-xs text-muted">
        Interactive 3D view is unavailable on this device.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full w-full">
      <WebGLErrorBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-ink text-xs text-muted">
            Unable to load 3D residence model.
          </div>
        }
      >
        <Canvas
          shadows={isLite ? false : { type: THREE.PCFShadowMap }}
          dpr={dpr}
          frameloop={isPaused ? "demand" : "always"}
          gl={{ antialias: !isLite, powerPreference: "high-performance" }}
          camera={{ position: [10.5, 6.4, 11.8], fov: 42, near: 0.2, far: 450 }}
          style={{ touchAction: "pan-y" }}
          aria-label="3D cutaway residence rotating in a natural outdoor atmosphere"
        >
          <PerformanceMonitor onDecline={onDecline} />
          <Lights preset={lightingPreset} reducedMotion={reducedMotion} />
          <NaturalEnvironment preset={lightingPreset} />
          <CutawayResidence rooms={rooms} preset={lightingPreset} />
          <OrbitRig
            targetPos={targetPos}
            distance={distance}
            scrollAzimuthRef={scrollAzimuthRef}
            reducedMotion={reducedMotion}
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
