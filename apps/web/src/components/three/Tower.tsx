"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { LightingPreset } from "@/lib/store";
import { TOTAL_LEVELS, type TowerId } from "@/lib/units";

export const FLOOR_HEIGHT = 3.2;
export const TOWER_WIDTH = 22;
export const TOWER_DEPTH = 18;
export const TOWER_OFFSET_X = 20;

interface TowerProps {
  tower: TowerId;
  positionX: number;
  selectedTower?: TowerId;
  selectedLevel?: number;
  hoveredTarget: { tower: TowerId; level: number } | null;
  lightingPreset: LightingPreset;
  reducedMotion: boolean;
  interactive?: boolean;
  onSelectLevel?: (tower: TowerId, level: number) => void;
  onHoverLevel?: (target: { tower: TowerId; level: number } | null) => void;
}

const WINDOWS_EMISSIVE: Record<LightingPreset, number> = {
  day: 0.05,
  sunset: 0.65,
  night: 1.35,
};

export default function Tower({
  tower,
  positionX,
  selectedTower,
  selectedLevel,
  hoveredTarget,
  lightingPreset,
  reducedMotion,
  interactive = false,
  onSelectLevel,
  onHoverLevel,
}: TowerProps) {
  const slabsRef = useRef<THREE.InstancedMesh>(null);
  const balustradesRef = useRef<THREE.InstancedMesh>(null);
  const mullionsRef = useRef<THREE.InstancedMesh>(null);
  const glassMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const skyGlassMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const highlightMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const elapsedRef = useRef(0);

  const lowerLevels = 15;
  const upperLevels = TOTAL_LEVELS - lowerLevels;
  const lowerHeight = lowerLevels * FLOOR_HEIGHT;
  const upperHeight = upperLevels * FLOOR_HEIGHT;
  const totalHeight = TOTAL_LEVELS * FLOOR_HEIGHT;

  const mullionOffsets = useMemo(() => [-8.4, -4.2, 0, 4.2, 8.4], []);

  const materials = useMemo(
    () => ({
      slab: new THREE.MeshStandardMaterial({
        color: "#DDE3EC",
        roughness: 0.62,
        metalness: 0.08,
      }),
      balustrade: new THREE.MeshStandardMaterial({
        color: "#7BA2C4",
        roughness: 0.1,
        metalness: 0.4,
        transparent: true,
        opacity: 0.48,
      }),
      mullion: new THREE.MeshStandardMaterial({
        color: "#253142",
        roughness: 0.35,
        metalness: 0.78,
      }),
      crownGlow: new THREE.MeshStandardMaterial({
        color: "#FFE2BA",
        emissive: "#FF8A47",
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
      core: new THREE.MeshStandardMaterial({ color: "#0B111C", roughness: 0.85 }),
      lobbyGlow: new THREE.MeshStandardMaterial({
        color: "#FF8A50",
        emissive: "#FF5A2C",
        emissiveIntensity: 0.85,
        roughness: 0.25,
      }),
      hitbox: new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    }),
    []
  );

  const windowEmissiveMap = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#080D16";
    ctx.fillRect(0, 0, 256, 512);

    const cols = 8;
    const rows = 20;
    const cw = 256 / cols;
    const rh = 512 / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const seed = (r * 37 + c * 17 + (tower === "A" ? 5 : 13)) % 11;
        if (seed < 4) {

          ctx.fillStyle = seed % 2 === 0 ? "#FFD7A3" : "#FFB878";
        } else if (seed === 5) {

          ctx.fillStyle = "#9CC3FF";
        } else if (seed === 7) {

          ctx.fillStyle = "#4A566B";
        } else {

          ctx.fillStyle = "#0E1624";
        }
        ctx.fillRect(c * cw + 3, r * rh + 4, cw - 6, rh - 8);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }, [tower]);

  useEffect(() => {
    return () => {
      windowEmissiveMap?.dispose();
    };
  }, [windowEmissiveMap]);

  useFrame((_, delta) => {
    elapsedRef.current += delta;
    const targetEmissive = WINDOWS_EMISSIVE[lightingPreset];
    const alpha = reducedMotion ? 1 : Math.min(1, delta * 2.2);

    if (
      glassMatRef.current &&
      Math.abs(glassMatRef.current.emissiveIntensity - targetEmissive) > 0.002
    ) {
      glassMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        glassMatRef.current.emissiveIntensity,
        targetEmissive,
        alpha
      );
    }
    if (
      skyGlassMatRef.current &&
      Math.abs(skyGlassMatRef.current.emissiveIntensity - targetEmissive) > 0.002
    ) {
      skyGlassMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        skyGlassMatRef.current.emissiveIntensity,
        targetEmissive,
        alpha
      );
    }

    if (highlightMatRef.current) {
      highlightMatRef.current.opacity = reducedMotion
        ? 0.45
        : 0.35 + 0.14 * Math.sin(elapsedRef.current * 2.6);
    }
  });

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (slabsRef.current) {
      for (let i = 0; i < TOTAL_LEVELS; i++) {
        const y = (i + 1) * FLOOR_HEIGHT;
        const scale = i >= lowerLevels ? 0.9 : 1;
        dummy.position.set(0, y, 0);
        dummy.scale.set(scale, 1, scale);
        dummy.updateMatrix();
        slabsRef.current.setMatrixAt(i, dummy.matrix);
      }
      slabsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (balustradesRef.current) {
      for (let i = 0; i < TOTAL_LEVELS; i++) {
        const y = i * FLOOR_HEIGHT + 0.72;
        const scale = i >= lowerLevels ? 0.9 : 1;
        dummy.position.set(0, y, 0);
        dummy.scale.set(scale, 1, scale);
        dummy.updateMatrix();
        balustradesRef.current.setMatrixAt(i, dummy.matrix);
      }
      balustradesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (mullionsRef.current) {
      let idx = 0;
      for (let i = 0; i < TOTAL_LEVELS; i++) {
        const y = (i + 0.5) * FLOOR_HEIGHT;
        const scale = i >= lowerLevels ? 0.9 : 1;
        const halfD = (TOWER_DEPTH * scale) / 2 - 0.55;
        for (const ox of mullionOffsets) {
          dummy.position.set(ox * scale, y, halfD);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          mullionsRef.current.setMatrixAt(idx++, dummy.matrix);

          dummy.position.set(ox * scale, y, -halfD);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          mullionsRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      mullionsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [mullionOffsets]);

  const activeHighlightLevel =
    selectedTower === tower && selectedLevel ? selectedLevel : null;
  const hoverHighlightLevel =
    hoveredTarget?.tower === tower ? hoveredTarget.level : null;

  return (
    <group position={[positionX, 1.3, 0]}>

      <mesh position={[0, 1.4, 0]} material={materials.lobbyGlow}>
        <boxGeometry args={[TOWER_WIDTH - 2.2, 2.8, TOWER_DEPTH - 2.2]} />
      </mesh>

      <mesh
        position={[0, totalHeight / 2, 0]}
        material={materials.core}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[TOWER_WIDTH * 0.4, totalHeight, TOWER_DEPTH * 0.4]} />
      </mesh>

      <mesh position={[0, lowerHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[TOWER_WIDTH - 1.4, lowerHeight, TOWER_DEPTH - 1.4]} />
        <meshStandardMaterial
          ref={glassMatRef}
          color="#162436"
          roughness={0.14}
          metalness={0.62}
          emissive="#FFFFFF"
          emissiveMap={windowEmissiveMap ?? undefined}
          emissiveIntensity={WINDOWS_EMISSIVE[lightingPreset]}
        />
      </mesh>

      <mesh
        position={[0, lowerHeight + upperHeight / 2, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry
          args={[
            (TOWER_WIDTH - 1.4) * 0.9,
            upperHeight,
            (TOWER_DEPTH - 1.4) * 0.9,
          ]}
        />
        <meshStandardMaterial
          ref={skyGlassMatRef}
          color="#162436"
          roughness={0.14}
          metalness={0.62}
          emissive="#FFFFFF"
          emissiveMap={windowEmissiveMap ?? undefined}
          emissiveIntensity={WINDOWS_EMISSIVE[lightingPreset]}
        />
      </mesh>

      <instancedMesh
        ref={slabsRef}
        args={[undefined, materials.slab, TOTAL_LEVELS]}
        receiveShadow
      >
        <boxGeometry args={[TOWER_WIDTH + 1.8, 0.52, TOWER_DEPTH + 1.8]} />
      </instancedMesh>

      <instancedMesh
        ref={balustradesRef}
        args={[undefined, materials.balustrade, TOTAL_LEVELS]}
      >
        <boxGeometry args={[TOWER_WIDTH + 1.5, 1.05, TOWER_DEPTH + 1.5]} />
      </instancedMesh>

      <instancedMesh
        ref={mullionsRef}
        args={[undefined, materials.mullion, TOTAL_LEVELS * mullionOffsets.length * 2]}
      >
        <boxGeometry args={[0.26, FLOOR_HEIGHT - 0.34, 0.36]} />
      </instancedMesh>

      <mesh position={[0, totalHeight + 0.55, 0]} material={materials.slab} castShadow>
        <boxGeometry args={[TOWER_WIDTH * 0.92, 0.7, TOWER_DEPTH * 0.92]} />
      </mesh>
      <mesh position={[0, totalHeight + 1.0, 0]} material={materials.crownGlow}>
        <boxGeometry args={[TOWER_WIDTH * 0.88, 0.16, TOWER_DEPTH * 0.88]} />
      </mesh>
      <mesh position={[0, totalHeight + 1.35, 0]} material={materials.mullion}>
        <boxGeometry args={[TOWER_WIDTH * 0.72, 0.35, TOWER_DEPTH * 0.72]} />
      </mesh>

      {activeHighlightLevel !== null && (
        <mesh
          position={[0, (activeHighlightLevel - 0.5) * FLOOR_HEIGHT, 0]}
        >
          <boxGeometry
            args={[
              (activeHighlightLevel > lowerLevels ? 0.9 : 1) * (TOWER_WIDTH + 1.8),
              FLOOR_HEIGHT + 0.12,
              (activeHighlightLevel > lowerLevels ? 0.9 : 1) * (TOWER_DEPTH + 1.8),
            ]}
          />
          <meshStandardMaterial
            ref={highlightMatRef}
            color="#FF5A2C"
            emissive="#FF5A2C"
            emissiveIntensity={1.25}
            transparent
            opacity={0.45}
            depthWrite={false}
          />
        </mesh>
      )}

      {hoverHighlightLevel !== null && hoverHighlightLevel !== activeHighlightLevel && (
        <mesh
          position={[0, (hoverHighlightLevel - 0.5) * FLOOR_HEIGHT, 0]}
        >
          <boxGeometry
            args={[
              (hoverHighlightLevel > lowerLevels ? 0.9 : 1) * (TOWER_WIDTH + 1.6),
              FLOOR_HEIGHT + 0.08,
              (hoverHighlightLevel > lowerLevels ? 0.9 : 1) * (TOWER_DEPTH + 1.6),
            ]}
          />
          <meshStandardMaterial
            color="#F3F5F8"
            emissive="#FF5A2C"
            emissiveIntensity={0.65}
            transparent
            opacity={0.28}
            depthWrite={false}
          />
        </mesh>
      )}

      {interactive &&
        Array.from({ length: TOTAL_LEVELS }, (_, idx) => {
          const level = idx + 1;
          const y = (level - 0.5) * FLOOR_HEIGHT;
          const scale = level > lowerLevels ? 0.9 : 1;
          return (
            <mesh
              key={level}
              position={[0, y, 0]}
              material={materials.hitbox}
              userData={{ tower, level }}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                onHoverLevel?.({ tower, level });
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                onHoverLevel?.(null);
                document.body.style.cursor = "auto";
              }}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                onSelectLevel?.(tower, level);
              }}
            >
              <boxGeometry
                args={[
                  (TOWER_WIDTH + 1.6) * scale,
                  FLOOR_HEIGHT,
                  (TOWER_DEPTH + 1.6) * scale,
                ]}
              />
            </mesh>
          );
        })}
    </group>
  );
}
