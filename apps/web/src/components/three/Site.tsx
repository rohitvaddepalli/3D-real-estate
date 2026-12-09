"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LightingPreset } from "@/lib/store";

const TREE_COORDS: Array<[number, number, number, number]> = [

  [-44, 0, 24, 1.15],
  [-34, 0, 29, 0.95],
  [-22, 0, 26, 1.05],
  [22, 0, 26, 1.0],
  [34, 0, 29, 1.1],
  [44, 0, 24, 0.9],
  [-46, 0, -20, 1.2],
  [-18, 0, -24, 1.05],
  [18, 0, -24, 1.1],
  [46, 0, -20, 1.15],
  [-50, 0, 4, 1.0],
  [50, 0, 4, 1.05],
  [-48, 0, -10, 0.85],
  [48, 0, -10, 0.9],

  [-75, 0, 34, 1.1],
  [-55, 0, 34, 1.0],
  [-35, 0, 34, 1.05],
  [-16, 0, 34, 0.95],
  [16, 0, 34, 0.95],
  [35, 0, 34, 1.05],
  [55, 0, 34, 1.0],
  [75, 0, 34, 1.1],
  [-75, 0, 56, 1.15],
  [-45, 0, 56, 1.0],
  [-15, 0, 56, 1.05],
  [15, 0, 56, 1.05],
  [45, 0, 56, 1.0],
  [75, 0, 56, 1.15],
];

const BOLLARD_COORDS: Array<[number, number, number]> = [
  [-9, 0.4, 22],
  [9, 0.4, 22],
  [-9, 0.4, 30],
  [9, 0.4, 30],
  [-15, 1.2, 12],
  [15, 1.2, 12],
];

const STREETLAMP_X = [-90, -60, -30, 0, 30, 60, 90];

const DASH_X = Array.from({ length: 18 }, (_, i) => -136 + i * 16);

const SKYLINE_BUILDINGS: Array<[number, number, number, number, number]> = [

  [-210, -140, 22, 42, 20],
  [-175, -165, 26, 62, 22],
  [-140, -135, 20, 48, 18],
  [-110, -175, 28, 76, 24],
  [-80, -145, 22, 54, 20],
  [-52, -185, 24, 82, 22],
  [-24, -155, 18, 46, 18],
  [8, -190, 26, 72, 22],
  [38, -150, 20, 52, 18],
  [68, -180, 28, 86, 24],
  [98, -140, 22, 56, 20],
  [130, -170, 26, 68, 22],
  [162, -135, 20, 44, 18],
  [195, -160, 24, 58, 22],
  [228, -130, 22, 40, 18],

  [-195, -75, 20, 36, 18],
  [-160, -95, 24, 50, 20],
  [-125, -80, 18, 34, 18],
  [125, -80, 18, 38, 18],
  [160, -95, 24, 52, 20],
  [195, -75, 20, 34, 18],

  [-155, -225, 32, 92, 26],
  [-95, -235, 30, 105, 26],
  [-30, -240, 34, 96, 28],
  [35, -235, 30, 110, 26],
  [100, -230, 32, 94, 26],
  [165, -220, 28, 78, 24],
];

interface CarSpec {
  baseX: number;
  z: number;
  speed: number;
  dir: 1 | -1;
}

const CARS: CarSpec[] = [
  { baseX: -70, z: 42.5, speed: 12, dir: 1 },
  { baseX: 15, z: 42.5, speed: 12, dir: 1 },
  { baseX: 85, z: 42.5, speed: 12, dir: 1 },
  { baseX: 60, z: 47.5, speed: 14, dir: -1 },
  { baseX: -25, z: 47.5, speed: 14, dir: -1 },
  { baseX: -95, z: 47.5, speed: 14, dir: -1 },

  { baseX: -5.2, z: 26, speed: 0, dir: 1 },
  { baseX: 5.2, z: 29, speed: 0, dir: -1 },
];

export default function Site({
  lightingPreset,
  lite = false,
}: {
  lightingPreset: LightingPreset;
  lite?: boolean;
}) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyLowerRef = useRef<THREE.InstancedMesh>(null);
  const canopyUpperRef = useRef<THREE.InstancedMesh>(null);
  const bollardRef = useRef<THREE.InstancedMesh>(null);
  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh>(null);
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const skylineRef = useRef<THREE.InstancedMesh>(null);
  const skylineRoofRef = useRef<THREE.InstancedMesh>(null);
  const carBodyRef = useRef<THREE.InstancedMesh>(null);
  const carCabinRef = useRef<THREE.InstancedMesh>(null);
  const carDummy = useMemo(() => new THREE.Object3D(), []);
  const elapsedRef = useRef(0);

  const skylineWindowMap = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#080D16";
    ctx.fillRect(0, 0, 128, 256);

    const cols = 8;
    const rows = 24;
    const cw = 128 / cols;
    const rh = 256 / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const seed = (r * 29 + c * 13) % 9;
        if (seed < 3) {
          ctx.fillStyle = seed === 0 ? "#FFD49E" : "#BBD3FF";
          ctx.fillRect(c * cw + 2, r * rh + 3, cw - 4, rh - 5);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      skylineWindowMap?.dispose();
    };
  }, [skylineWindowMap]);

  const skylineEmissiveIntensity =
    lightingPreset === "night" ? 1.15 : lightingPreset === "sunset" ? 0.35 : 0.0;

  const materials = useMemo(
    () => ({
      ground: new THREE.MeshStandardMaterial({ color: "#121A22", roughness: 0.95 }),
      lawn: new THREE.MeshStandardMaterial({ color: "#1C2E28", roughness: 0.9 }),
      road: new THREE.MeshStandardMaterial({ color: "#151B24", roughness: 0.84 }),
      sidewalk: new THREE.MeshStandardMaterial({ color: "#343E4D", roughness: 0.85 }),
      dash: new THREE.MeshStandardMaterial({ color: "#C5CDD8", roughness: 0.6 }),
      podium: new THREE.MeshStandardMaterial({ color: "#B8C2D0", roughness: 0.8 }),
      podiumDark: new THREE.MeshStandardMaterial({ color: "#1A2436", roughness: 0.78 }),
      trim: new THREE.MeshStandardMaterial({
        color: "#384B66",
        roughness: 0.35,
        metalness: 0.75,
      }),
      pool: new THREE.MeshStandardMaterial({
        color: "#174E70",
        roughness: 0.08,
        metalness: 0.68,
      }),
      trunk: new THREE.MeshStandardMaterial({ color: "#42342C", roughness: 0.9 }),
      canopy: new THREE.MeshStandardMaterial({ color: "#2E5448", roughness: 0.82 }),
      canopyTip: new THREE.MeshStandardMaterial({ color: "#3E6B5C", roughness: 0.8 }),
      bollardGlow: new THREE.MeshStandardMaterial({
        color: "#FF8A50",
        emissive: "#FF5A2C",
        emissiveIntensity: 1.5,
      }),
      lampPole: new THREE.MeshStandardMaterial({
        color: "#2C384B",
        metalness: 0.7,
        roughness: 0.35,
      }),
      lampGlow: new THREE.MeshStandardMaterial({
        color: "#FFE3B8",
        emissive: "#FFB16B",
        emissiveIntensity: 1.4,
      }),
      carBody: new THREE.MeshStandardMaterial({
        color: "#CBD5E1",
        metalness: 0.65,
        roughness: 0.28,
      }),
      carCabin: new THREE.MeshStandardMaterial({
        color: "#1E293B",
        metalness: 0.5,
        roughness: 0.15,
      }),
      horizonCity: new THREE.MeshStandardMaterial({
        color: "#2C3A4E",
        roughness: 0.85,
        metalness: 0.15,
      }),
      horizonRoof: new THREE.MeshStandardMaterial({
        color: "#435670",
        roughness: 0.7,
        metalness: 0.25,
      }),
    }),
    []
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();

    TREE_COORDS.forEach(([x, y, z, s], i) => {
      if (trunkRef.current) {
        dummy.position.set(x, y + 2.0 * s, z);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (canopyLowerRef.current) {
        dummy.position.set(x, y + 5.2 * s, z);
        dummy.scale.set(s, s * 0.85, s);
        dummy.updateMatrix();
        canopyLowerRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (canopyUpperRef.current) {
        dummy.position.set(x + 0.4 * s, y + 6.9 * s, z - 0.3 * s);
        dummy.scale.set(s * 0.72, s * 0.75, s * 0.72);
        dummy.updateMatrix();
        canopyUpperRef.current.setMatrixAt(i, dummy.matrix);
      }
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (canopyLowerRef.current) canopyLowerRef.current.instanceMatrix.needsUpdate = true;
    if (canopyUpperRef.current) canopyUpperRef.current.instanceMatrix.needsUpdate = true;

    if (bollardRef.current) {
      BOLLARD_COORDS.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bollardRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lampPoleRef.current && lampHeadRef.current) {
      let idx = 0;
      for (const x of STREETLAMP_X) {
        for (const z of [37, 53]) {
          dummy.position.set(x, 3.2, z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          lampPoleRef.current.setMatrixAt(idx, dummy.matrix);

          dummy.position.set(x, 6.5, z);
          dummy.updateMatrix();
          lampHeadRef.current.setMatrixAt(idx, dummy.matrix);
          idx++;
        }
      }
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampHeadRef.current.instanceMatrix.needsUpdate = true;
    }

    if (dashRef.current) {
      DASH_X.forEach((x, i) => {
        dummy.position.set(x, 0.14, 45);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        dashRef.current!.setMatrixAt(i, dummy.matrix);
      });
      dashRef.current.instanceMatrix.needsUpdate = true;
    }

    if (skylineRef.current && skylineRoofRef.current) {
      const count = lite ? Math.ceil(SKYLINE_BUILDINGS.length / 2) : SKYLINE_BUILDINGS.length;
      skylineRef.current.count = count;
      skylineRoofRef.current.count = count;
      SKYLINE_BUILDINGS.slice(0, count).forEach(([x, z, w, h, d], i) => {
        dummy.position.set(x, h / 2, z);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        skylineRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, h + 0.8, z);
        dummy.scale.set(w * 0.78, 1.6, d * 0.78);
        dummy.updateMatrix();
        skylineRoofRef.current!.setMatrixAt(i, dummy.matrix);
      });
      skylineRef.current.instanceMatrix.needsUpdate = true;
      skylineRoofRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [lite]);

  useFrame((_, delta) => {
    if (!carBodyRef.current || !carCabinRef.current) return;
    if (!lite) {
      elapsedRef.current += delta;
    }
    const t = elapsedRef.current;
    CARS.forEach((car, i) => {
      let x = car.baseX;
      if (car.speed > 0) {
        const span = 280;
        const offset = (t * car.speed * car.dir + car.baseX + 140) % span;
        x = (offset < 0 ? offset + span : offset) - 140;
      }
      const rotY = car.dir === 1 ? 0 : Math.PI;

      carDummy.position.set(x, 0.55, car.z);
      carDummy.rotation.set(0, rotY, 0);
      carDummy.scale.set(1, 1, 1);
      carDummy.updateMatrix();
      carBodyRef.current!.setMatrixAt(i, carDummy.matrix);

      carDummy.position.set(x - 0.25 * car.dir, 1.1, car.z);
      carDummy.updateMatrix();
      carCabinRef.current!.setMatrixAt(i, carDummy.matrix);
    });
    carBodyRef.current.instanceMatrix.needsUpdate = true;
    carCabinRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        material={materials.ground}
        receiveShadow
      >
        <planeGeometry args={[640, 640]} />
      </mesh>

      <mesh position={[0, 0.05, 2]} material={materials.lawn} receiveShadow>
        <boxGeometry args={[150, 0.1, 74]} />
      </mesh>
      <mesh position={[0, 0.05, 72]} material={materials.lawn} receiveShadow>
        <boxGeometry args={[280, 0.1, 34]} />
      </mesh>

      <mesh position={[0, 0.07, 45]} material={materials.sidewalk} receiveShadow>
        <boxGeometry args={[320, 0.1, 18]} />
      </mesh>

      <mesh position={[0, 0.11, 45]} material={materials.road} receiveShadow>
        <boxGeometry args={[320, 0.08, 12.5]} />
      </mesh>
      <mesh position={[0, 0.11, 28]} material={materials.road} receiveShadow>
        <boxGeometry args={[15, 0.08, 24]} />
      </mesh>

      <mesh position={[-78, 0.11, 10]} material={materials.road} receiveShadow>
        <boxGeometry args={[11, 0.08, 180]} />
      </mesh>
      <mesh position={[78, 0.11, 10]} material={materials.road} receiveShadow>
        <boxGeometry args={[11, 0.08, 180]} />
      </mesh>

      <instancedMesh
        ref={dashRef}
        args={[undefined, materials.dash, DASH_X.length]}
      >
        <boxGeometry args={[6.5, 0.04, 0.28]} />
      </instancedMesh>

      <mesh position={[0, 0.5, 0]} material={materials.podiumDark} receiveShadow>
        <boxGeometry args={[92, 0.9, 38]} />
      </mesh>
      <mesh position={[0, 1.05, 0]} material={materials.podium} castShadow receiveShadow>
        <boxGeometry args={[88, 0.4, 34]} />
      </mesh>
      <mesh position={[0, 1.27, 0]} material={materials.trim}>
        <boxGeometry args={[88.4, 0.08, 34.4]} />
      </mesh>

      <mesh position={[0, 1.32, 11.5]} material={materials.pool} receiveShadow>
        <boxGeometry args={[28, 0.12, 9.5]} />
      </mesh>
      <mesh position={[0, 1.3, 11.5]} material={materials.trim}>
        <boxGeometry args={[28.4, 0.08, 9.9]} />
      </mesh>

      <instancedMesh
        ref={bollardRef}
        args={[undefined, materials.bollardGlow, BOLLARD_COORDS.length]}
      >
        <cylinderGeometry args={[0.16, 0.2, 0.9, 8]} />
      </instancedMesh>

      <instancedMesh
        ref={lampPoleRef}
        args={[undefined, materials.lampPole, STREETLAMP_X.length * 2]}
      >
        <cylinderGeometry args={[0.12, 0.16, 6.4, 6]} />
      </instancedMesh>
      <instancedMesh
        ref={lampHeadRef}
        args={[undefined, materials.lampGlow, STREETLAMP_X.length * 2]}
      >
        <boxGeometry args={[0.9, 0.22, 0.45]} />
      </instancedMesh>

      <instancedMesh
        ref={carBodyRef}
        args={[undefined, materials.carBody, CARS.length]}
        castShadow
      >
        <boxGeometry args={[4.4, 0.82, 1.9]} />
      </instancedMesh>
      <instancedMesh
        ref={carCabinRef}
        args={[undefined, materials.carCabin, CARS.length]}
      >
        <boxGeometry args={[2.3, 0.65, 1.65]} />
      </instancedMesh>

      <instancedMesh
        ref={trunkRef}
        args={[undefined, materials.trunk, TREE_COORDS.length]}
        castShadow
      >
        <cylinderGeometry args={[0.32, 0.48, 4.0, 6]} />
      </instancedMesh>
      <instancedMesh
        ref={canopyLowerRef}
        args={[undefined, materials.canopy, TREE_COORDS.length]}
        castShadow
      >
        <dodecahedronGeometry args={[2.9, 0]} />
      </instancedMesh>
      <instancedMesh
        ref={canopyUpperRef}
        args={[undefined, materials.canopyTip, TREE_COORDS.length]}
      >
        <dodecahedronGeometry args={[2.3, 0]} />
      </instancedMesh>

      <instancedMesh
        ref={skylineRef}
        args={[undefined, undefined, SKYLINE_BUILDINGS.length]}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#2C3A4E"
          roughness={0.85}
          metalness={0.15}
          emissive="#FFFFFF"
          emissiveMap={skylineWindowMap ?? undefined}
          emissiveIntensity={skylineEmissiveIntensity}
        />
      </instancedMesh>
      <instancedMesh
        ref={skylineRoofRef}
        args={[undefined, materials.horizonRoof, SKYLINE_BUILDINGS.length]}
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
    </group>
  );
}
