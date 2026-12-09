"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { CameraControls, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { Flame, LampFloor, Sparkles } from "lucide-react";
import { useExplorerStore, type LightingPreset } from "@/lib/store";
import { useScenePerformance } from "@/lib/useScenePerformance";
import LightingSwitch from "@/components/ui/LightingSwitch";
import {
  WebGLErrorBoundary,
  isWebGLSupported,
} from "@/components/building/WebGLErrorBoundary";

export type RoomCameraPreset = "overview" | "lounge" | "hearth" | "terrace";

const CAMERA_PRESETS: Record<
  RoomCameraPreset,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: {
    label: "Overview",
    pos: [3.8, 2.25, 3.9],
    target: [-0.4, 1.05, -0.5],
  },
  lounge: {
    label: "Lounge",
    pos: [2.2, 1.45, 2.3],
    target: [-1.4, 0.75, -0.4],
  },
  hearth: {
    label: "Hearth",
    pos: [-1.1, 1.35, 2.8],
    target: [-1.2, 0.9, -3.5],
  },
  terrace: {
    label: "Terrace View",
    pos: [-2.6, 1.65, 1.6],
    target: [3.5, 1.3, -1.8],
  },
};

const AMBIENCE_CONFIG: Record<
  LightingPreset,
  {
    bg: string;
    skyTop: string;
    skyHorizon: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    ambientColor: string;
    ambientIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    windowGlow: string;
    windowEmissive: number;
    coveIntensity: number;
    cityGlow: number;
  }
> = {
  day: {
    bg: "#8DBBE6",
    skyTop: "#2E6BB5",
    skyHorizon: "#DCE8F2",
    sunColor: "#FFF9EE",
    sunIntensity: 2.8,
    sunPos: [10, 8.5, -5],
    ambientColor: "#DCE9F7",
    ambientIntensity: 0.45,
    hemiSky: "#D6E8FA",
    hemiGround: "#7A6E5F",
    hemiIntensity: 0.65,
    windowGlow: "#F4F8FC",
    windowEmissive: 0.35,
    coveIntensity: 0.35,
    cityGlow: 0.15,
  },
  sunset: {
    bg: "#3B2D44",
    skyTop: "#1B2848",
    skyHorizon: "#F39A58",
    sunColor: "#FFAD69",
    sunIntensity: 3.1,
    sunPos: [12, 3.6, -4],
    ambientColor: "#D99C7E",
    ambientIntensity: 0.32,
    hemiSky: "#C78E82",
    hemiGround: "#3B2D26",
    hemiIntensity: 0.55,
    windowGlow: "#FFC68A",
    windowEmissive: 0.65,
    coveIntensity: 0.9,
    cityGlow: 0.95,
  },
  night: {
    bg: "#070B14",
    skyTop: "#050914",
    skyHorizon: "#182848",
    sunColor: "#94B4FF",
    sunIntensity: 0.9,
    sunPos: [9, 7, -6],
    ambientColor: "#243554",
    ambientIntensity: 0.25,
    hemiSky: "#2C436E",
    hemiGround: "#1A1410",
    hemiIntensity: 0.4,
    windowGlow: "#233A63",
    windowEmissive: 0.18,
    coveIntensity: 1.35,
    cityGlow: 1.45,
  },
};

function useProceduralTextures() {
  return useMemo(() => {
    if (typeof document === "undefined") {
      return { wood: null, stone: null, rug: null, art: null };
    }

    const woodCanvas = document.createElement("canvas");
    woodCanvas.width = 256;
    woodCanvas.height = 256;
    const wCtx = woodCanvas.getContext("2d");
    if (wCtx) {
      wCtx.fillStyle = "#8C6747";
      wCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 90; i++) {
        const y = (i * 256) / 90;
        wCtx.fillStyle = i % 2 === 0 ? "rgba(62,40,22,0.16)" : "rgba(210,175,135,0.1)";
        wCtx.fillRect(0, y, 256, 2);
      }
      for (let p = 0; p < 4; p++) {
        wCtx.fillStyle = "rgba(40,25,14,0.22)";
        wCtx.fillRect(0, p * 64, 256, 1.5);
      }
    }
    const wood = new THREE.CanvasTexture(woodCanvas);
    wood.colorSpace = THREE.SRGBColorSpace;
    wood.wrapS = THREE.RepeatWrapping;
    wood.wrapT = THREE.RepeatWrapping;
    wood.repeat.set(2, 2);

    const stoneCanvas = document.createElement("canvas");
    stoneCanvas.width = 512;
    stoneCanvas.height = 512;
    const sCtx = stoneCanvas.getContext("2d");
    if (sCtx) {
      sCtx.fillStyle = "#D5CEC2";
      sCtx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 40; i++) {
        const y = (i * 512) / 40;
        sCtx.fillStyle = i % 3 === 0 ? "rgba(180,168,150,0.22)" : "rgba(240,235,226,0.2)";
        sCtx.fillRect(0, y, 512, 4 + (i % 5));
      }

      sCtx.strokeStyle = "rgba(130,120,108,0.25)";
      sCtx.lineWidth = 2;
      for (let g = 0; g <= 512; g += 128) {
        sCtx.beginPath();
        sCtx.moveTo(g, 0);
        sCtx.lineTo(g, 512);
        sCtx.stroke();
        sCtx.beginPath();
        sCtx.moveTo(0, g);
        sCtx.lineTo(512, g);
        sCtx.stroke();
      }
    }
    const stone = new THREE.CanvasTexture(stoneCanvas);
    stone.colorSpace = THREE.SRGBColorSpace;
    stone.wrapS = THREE.RepeatWrapping;
    stone.wrapT = THREE.RepeatWrapping;
    stone.repeat.set(4, 3);

    const rugCanvas = document.createElement("canvas");
    rugCanvas.width = 256;
    rugCanvas.height = 256;
    const rCtx = rugCanvas.getContext("2d");
    if (rCtx) {
      rCtx.fillStyle = "#C9C0B1";
      rCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 4) {
        for (let x = 0; x < 256; x += 4) {
          rCtx.fillStyle =
            (x + y) % 8 === 0 ? "rgba(255,250,242,0.2)" : "rgba(110,98,84,0.12)";
          rCtx.fillRect(x, y, 2, 2);
        }
      }
      rCtx.strokeStyle = "rgba(120,104,88,0.35)";
      rCtx.lineWidth = 6;
      rCtx.strokeRect(12, 12, 232, 232);
    }
    const rug = new THREE.CanvasTexture(rugCanvas);
    rug.colorSpace = THREE.SRGBColorSpace;

    const artCanvas = document.createElement("canvas");
    artCanvas.width = 256;
    artCanvas.height = 320;
    const aCtx = artCanvas.getContext("2d");
    if (aCtx) {
      aCtx.fillStyle = "#EFEAE0";
      aCtx.fillRect(0, 0, 256, 320);
      aCtx.fillStyle = "#1E2530";
      aCtx.beginPath();
      aCtx.arc(128, 130, 68, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.fillStyle = "#D47A46";
      aCtx.beginPath();
      aCtx.arc(152, 185, 48, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.fillStyle = "#C8B89E";
      aCtx.fillRect(46, 235, 164, 18);
    }
    const art = new THREE.CanvasTexture(artCanvas);
    art.colorSpace = THREE.SRGBColorSpace;

    return { wood, stone, rug, art };
  }, []);
}

function DustMotes({ reducedMotion }: { reducedMotion: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const elapsedRef = useRef(0);

  const positions = useMemo(() => {
    const count = 90;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.sin(i * 12.9898) * 0.5) * 7.5;
      arr[i * 3 + 1] = 0.35 + ((i * 0.618) % 1) * 2.7;
      arr[i * 3 + 2] = (Math.cos(i * 78.233) * 0.5) * 6.5;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current || reducedMotion) return;
    elapsedRef.current += delta;
    const t = elapsedRef.current;
    pointsRef.current.rotation.y = t * 0.02;
    pointsRef.current.position.y = Math.sin(t * 0.4) * 0.06;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#FFE4C4"
        size={0.028}
        transparent
        opacity={0.42}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function OutsideSkyline({
  preset,
}: {
  preset: LightingPreset;
}) {
  const cfg = AMBIENCE_CONFIG[preset];

  const towers = useMemo(
    () => [
      { x: 14, z: -9, w: 3.2, h: 12, d: 3.2 },
      { x: 18, z: -3, w: 3.6, h: 18, d: 3.6 },
      { x: 15, z: 4, w: 2.8, h: 10, d: 2.8 },
      { x: 22, z: -8, w: 4.0, h: 22, d: 4.0 },
      { x: 21, z: 2, w: 3.4, h: 15, d: 3.4 },
      { x: 16, z: 9, w: 3.0, h: 13, d: 3.0 },
    ],
    []
  );

  return (
    <group>

      <mesh position={[28, 4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[60, 32]} />
        <meshBasicMaterial color={cfg.skyHorizon} />
      </mesh>

      {towers.map((t, idx) => (
        <mesh key={idx} position={[t.x, t.h / 2 - 4, t.z]}>
          <boxGeometry args={[t.w, t.h, t.d]} />
          <meshStandardMaterial
            color="#121A28"
            roughness={0.5}
            metalness={0.4}
            emissive="#FFAD69"
            emissiveIntensity={preset === "day" ? 0.03 : cfg.cityGlow * 0.14}
          />
        </mesh>
      ))}
    </group>
  );
}

function RoomContent({
  preset,
  lampOn,
  hearthOn,
  cameraPreset,
  reducedMotion,
  onToggleLamp,
  onToggleHearth,
}: {
  preset: LightingPreset;
  lampOn: boolean;
  hearthOn: boolean;
  cameraPreset: RoomCameraPreset;
  reducedMotion: boolean;
  onToggleLamp: () => void;
  onToggleHearth: () => void;
}) {
  const controlsRef = useRef<CameraControls>(null);
  const candleLightRef = useRef<THREE.PointLight>(null);
  const hearthLightRef = useRef<THREE.PointLight>(null);
  const elapsedRef = useRef(0);
  const textures = useProceduralTextures();
  const cfg = AMBIENCE_CONFIG[preset];

  useEffect(() => {
    return () => {
      textures.wood?.dispose();
      textures.stone?.dispose();
      textures.rug?.dispose();
      textures.art?.dispose();
    };
  }, [textures]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const view = CAMERA_PRESETS[cameraPreset];
    controls.smoothTime = 0.55;
    controls.setLookAt(...view.pos, ...view.target, !reducedMotion);
  }, [cameraPreset, reducedMotion]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    elapsedRef.current += delta;
    const t = elapsedRef.current;
    if (candleLightRef.current) {
      candleLightRef.current.intensity =
        0.55 + Math.sin(t * 7.5) * 0.08 + Math.cos(t * 11.3) * 0.05;
    }
    if (hearthLightRef.current && hearthOn) {
      hearthLightRef.current.intensity =
        1.6 + Math.sin(t * 5.2) * 0.22 + Math.cos(t * 8.7) * 0.14;
    }
  });

  const slats = useMemo(() => Array.from({ length: 18 }, (_, i) => -4.2 + i * 0.16), []);

  return (
    <>
      <color attach="background" args={[cfg.bg]} />
      <fog attach="fog" args={[cfg.skyHorizon, 18, 48]} />

      <ambientLight color={cfg.ambientColor} intensity={cfg.ambientIntensity} />
      <hemisphereLight args={[cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity]} />
      <directionalLight
        position={cfg.sunPos}
        color={cfg.sunColor}
        intensity={cfg.sunIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />

      <pointLight
        position={[0, 3.1, -0.5]}
        color="#FFE2BA"
        intensity={cfg.coveIntensity}
        distance={11}
        decay={2}
      />

      <OutsideSkyline preset={preset} />

      <mesh position={[5.8, -0.04, 0]} receiveShadow>
        <boxGeometry args={[2.8, 0.08, 8.2]} />
        <meshStandardMaterial
          map={textures.wood ?? undefined}
          color="#785B40"
          roughness={0.75}
        />
      </mesh>

      <mesh position={[7.1, 0.55, 0]}>
        <boxGeometry args={[0.06, 1.1, 8.2]} />
        <meshStandardMaterial
          color="#8EB4D6"
          transparent
          opacity={0.35}
          roughness={0.1}
          metalness={0.4}
        />
      </mesh>
      <mesh position={[7.1, 1.12, 0]}>
        <boxGeometry args={[0.09, 0.05, 8.2]} />
        <meshStandardMaterial color="#252C36" metalness={0.8} roughness={0.3} />
      </mesh>

      <group position={[5.7, 0, -2.2]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.22, 0.56, 20]} />
          <meshStandardMaterial color="#36393F" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.06, 1.0, 10]} />
          <meshStandardMaterial color="#59412C" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.55, 0]} castShadow>
          <dodecahedronGeometry args={[0.52, 1]} />
          <meshStandardMaterial color="#4A6B4A" roughness={0.8} />
        </mesh>
        <mesh position={[0.25, 1.35, 0.18]} castShadow>
          <dodecahedronGeometry args={[0.35, 1]} />
          <meshStandardMaterial color="#587A54" roughness={0.8} />
        </mesh>
      </group>

      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[9.2, 8.2]} />
        <meshStandardMaterial
          map={textures.stone ?? undefined}
          color="#DED7CB"
          roughness={0.42}
          metalness={0.05}
        />
      </mesh>

      <mesh position={[0, 3.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.2, 8.2]} />
        <meshStandardMaterial color="#ECE7DE" roughness={0.85} />
      </mesh>

      <mesh position={[-0.2, 3.36, -3.75]}>
        <boxGeometry args={[7.8, 0.04, 0.14]} />
        <meshStandardMaterial
          color="#FFF1D6"
          emissive="#FFB978"
          emissiveIntensity={cfg.coveIntensity * 1.4}
        />
      </mesh>

      <mesh position={[0, 1.7, -4.1]} receiveShadow>
        <boxGeometry args={[9.2, 3.4, 0.18]} />
        <meshStandardMaterial color="#252930" roughness={0.78} />
      </mesh>

      {slats.map((xPos, i) => (
        <mesh key={i} position={[xPos, 1.7, -3.98]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 3.35, 0.06]} />
          <meshStandardMaterial
            map={textures.wood ?? undefined}
            color="#8F6948"
            roughness={0.62}
          />
        </mesh>
      ))}

      <mesh position={[-4.6, 1.7, 0]} receiveShadow>
        <boxGeometry args={[0.18, 3.4, 8.2]} />
        <meshStandardMaterial color="#E5DFD3" roughness={0.82} />
      </mesh>

      <group position={[-4.49, 1.68, -0.4]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.48, 1.84, 0.05]} />
          <meshStandardMaterial color="#B58E52" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.36, 1.72]} />
          <meshStandardMaterial map={textures.art ?? undefined} roughness={0.6} />
        </mesh>
      </group>

      <mesh position={[4.5, 3.32, 0]}>
        <boxGeometry args={[0.14, 0.16, 8.2]} />
        <meshStandardMaterial color="#1E232B" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[4.5, 0.06, 0]}>
        <boxGeometry args={[0.14, 0.12, 8.2]} />
        <meshStandardMaterial color="#1E232B" metalness={0.8} roughness={0.3} />
      </mesh>

      {[-3.9, -1.3, 1.3, 3.9].map((zPos, i) => (
        <mesh key={i} position={[4.5, 1.7, zPos]} castShadow>
          <boxGeometry args={[0.12, 3.35, 0.1]} />
          <meshStandardMaterial color="#1E232B" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}

      <mesh position={[4.5, 1.7, 0]}>
        <boxGeometry args={[0.02, 3.2, 8.0]} />
        <meshStandardMaterial
          color={cfg.windowGlow}
          emissive={cfg.windowGlow}
          emissiveIntensity={cfg.windowEmissive * 0.12}
          transparent
          opacity={0.14}
          roughness={0.05}
          metalness={0.9}
        />
      </mesh>

      <group position={[-0.2, 0, -3.72]}>

        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.34, 0.52]} />
          <meshStandardMaterial
            map={textures.wood ?? undefined}
            color="#7E5B3E"
            roughness={0.55}
          />
        </mesh>

        <mesh position={[0, 1.55, -0.22]} castShadow>
          <boxGeometry args={[2.2, 1.25, 0.05]} />
          <meshStandardMaterial color="#141820" roughness={0.2} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.55, -0.19]}>
          <planeGeometry args={[2.08, 1.14]} />
          <meshStandardMaterial
            color="#10151E"
            emissive="#2D3E58"
            emissiveIntensity={preset === "night" ? 0.35 : 0.1}
            roughness={0.15}
          />
        </mesh>

        <group
          position={[0, 0.16, 0.04]}
          onClick={(e) => {
            e.stopPropagation();
            onToggleHearth();
          }}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <mesh>
            <boxGeometry args={[2.1, 0.12, 0.24]} />
            <meshStandardMaterial color="#181A1F" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[1.85, 0.04, 0.08]} />
            <meshStandardMaterial
              color={hearthOn ? "#FF6A2B" : "#2B2624"}
              emissive={hearthOn ? "#FF5A1F" : "#000000"}
              emissiveIntensity={hearthOn ? 2.6 : 0}
            />
          </mesh>
          {hearthOn && (
            <pointLight
              ref={hearthLightRef}
              position={[0, 0.2, 0.35]}
              color="#FF7838"
              intensity={1.6}
              distance={4.5}
              decay={2}
            />
          )}
        </group>
      </group>

      <mesh position={[-0.6, 0.012, -0.2]} receiveShadow>
        <boxGeometry args={[4.6, 0.02, 3.6]} />
        <meshStandardMaterial map={textures.rug ?? undefined} roughness={0.95} />
      </mesh>

      <group position={[-1.4, 0, -0.3]}>

        <mesh position={[0, 0.1, 0.6]} castShadow receiveShadow>
          <boxGeometry args={[3.1, 0.12, 1.0]} />
          <meshStandardMaterial color="#59402B" roughness={0.6} />
        </mesh>
        <mesh position={[-1.05, 0.1, -0.4]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.12, 1.2]} />
          <meshStandardMaterial color="#59402B" roughness={0.6} />
        </mesh>

        <mesh position={[0, 0.3, 0.6]} castShadow receiveShadow>
          <boxGeometry args={[3.06, 0.28, 0.96]} />
          <meshStandardMaterial color="#EAE4D9" roughness={0.9} />
        </mesh>
        <mesh position={[-1.05, 0.3, -0.4]} castShadow receiveShadow>
          <boxGeometry args={[0.96, 0.28, 1.16]} />
          <meshStandardMaterial color="#EAE4D9" roughness={0.9} />
        </mesh>

        <mesh position={[0, 0.62, 1.0]} castShadow receiveShadow>
          <boxGeometry args={[3.06, 0.45, 0.2]} />
          <meshStandardMaterial color="#E5DFD3" roughness={0.9} />
        </mesh>
        <mesh position={[1.44, 0.52, 0.6]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 0.38, 0.96]} />
          <meshStandardMaterial color="#E5DFD3" roughness={0.9} />
        </mesh>

        <mesh position={[-1.1, 0.56, 0.78]} rotation={[-0.2, 0.2, 0.1]} castShadow>
          <boxGeometry args={[0.42, 0.38, 0.14]} />
          <meshStandardMaterial color="#C87E51" roughness={0.85} />
        </mesh>
        <mesh position={[0.95, 0.56, 0.78]} rotation={[-0.2, -0.15, -0.08]} castShadow>
          <boxGeometry args={[0.42, 0.38, 0.14]} />
          <meshStandardMaterial color="#2C3642" roughness={0.85} />
        </mesh>
        <mesh position={[0.05, 0.54, 0.8]} rotation={[-0.22, 0.05, 0]} castShadow>
          <boxGeometry args={[0.38, 0.34, 0.12]} />
          <meshStandardMaterial color="#D6CBB8" roughness={0.85} />
        </mesh>
      </group>

      <group position={[-0.6, 0, -1.6]}>

        <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.72, 0.72, 0.06, 36]} />
          <meshStandardMaterial
            map={textures.stone ?? undefined}
            color="#E6DFD3"
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.3, 0.3, 24]} />
          <meshStandardMaterial color="#B99256" metalness={0.78} roughness={0.28} />
        </mesh>

        <mesh position={[-0.22, 0.37, 0.12]} rotation={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.32, 0.04, 0.24]} />
          <meshStandardMaterial color="#232A34" roughness={0.7} />
        </mesh>
        <mesh position={[-0.21, 0.405, 0.11]} rotation={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[0.28, 0.03, 0.21]} />
          <meshStandardMaterial color="#EFEAE0" roughness={0.7} />
        </mesh>

        <mesh position={[0.22, 0.46, -0.14]} castShadow>
          <cylinderGeometry args={[0.06, 0.09, 0.22, 20]} />
          <meshStandardMaterial color="#C8B9A6" roughness={0.5} />
        </mesh>

        <mesh position={[0.05, 0.4, -0.18]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.09, 16]} />
          <meshStandardMaterial color="#7C4D30" roughness={0.4} />
        </mesh>
        <mesh position={[0.05, 0.46, -0.18]}>
          <sphereGeometry args={[0.015, 10, 10]} />
          <meshBasicMaterial color="#FFD089" />
        </mesh>
        <pointLight
          ref={candleLightRef}
          position={[0.05, 0.52, -0.18]}
          color="#FFB45E"
          intensity={0.55}
          distance={2.2}
          decay={2}
        />
      </group>

      <group position={[1.45, 0, -1.2]} rotation={[0, -0.75, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.74, 0.08, 0.72]} />
          <meshStandardMaterial color="#222831" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.16, 0.7]} />
          <meshStandardMaterial color="#9E623C" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.64, 0.28]} rotation={[-0.18, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.48, 0.14]} />
          <meshStandardMaterial color="#9E623C" roughness={0.58} />
        </mesh>
      </group>

      <group
        position={[-3.4, 0, 0.6]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleLamp();
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.06, 24]} />
          <meshStandardMaterial color="#272C35" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 2.25, 12]} />
          <meshStandardMaterial color="#C8A262" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0.38, 2.25, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, 0.78, 12]} />
          <meshStandardMaterial color="#C8A262" metalness={0.85} roughness={0.22} />
        </mesh>

        <mesh position={[0.76, 2.08, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.28, 0.26, 24]} />
          <meshStandardMaterial
            color="#F5EDE0"
            emissive={lampOn ? "#FFBA70" : "#000000"}
            emissiveIntensity={lampOn ? 1.1 : 0}
            roughness={0.65}
          />
        </mesh>
        {lampOn && (
          <pointLight
            position={[0.76, 1.9, 0]}
            color="#FFC582"
            intensity={2.4}
            distance={7}
            decay={2}
          />
        )}
      </group>

      <group position={[2.2, 0, 1.9]}>

        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.92, 0.9]} />
          <meshStandardMaterial
            map={textures.stone ?? undefined}
            color="#EAE5DC"
            roughness={0.25}
          />
        </mesh>

        {[-0.55, 0.55].map((xPos, i) => (
          <group key={i} position={[xPos, 0, 0.68]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.68, 10]} />
              <meshStandardMaterial color="#222730" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.68, 0]} castShadow>
              <cylinderGeometry args={[0.19, 0.18, 0.06, 20]} />
              <meshStandardMaterial color="#9E623C" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {[-0.62, 0, 0.62].map((xPos, i) => (
          <group key={i} position={[xPos, 2.35, 0]}>
            <mesh position={[0, 0.52, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 1.05, 8]} />
              <meshStandardMaterial color="#1E232B" metalness={0.8} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.11, 20, 20]} />
              <meshStandardMaterial
                color="#FFF3DF"
                emissive="#FFC47D"
                emissiveIntensity={preset === "day" ? 0.45 : 1.4}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}
        <pointLight
          position={[0, 2.1, 0]}
          color="#FFD296"
          intensity={preset === "day" ? 0.5 : 1.8}
          distance={6}
          decay={2}
        />
      </group>

      <DustMotes reducedMotion={reducedMotion} />

      <CameraControls
        ref={controlsRef}
        makeDefault
        smoothTime={0.55}
        minDistance={1.8}
        maxDistance={9.5}
        minPolarAngle={0.35}
        maxPolarAngle={1.52}
      />
    </>
  );
}

export default function RoomScene3D({
  title = "Residence Suite · 3D Living Room",
}: {
  title?: string;
}) {
  const [webglSupported] = useState(() => isWebGLSupported());
  const lightingPreset = useExplorerStore((s) => s.lightingPreset);
  const { containerRef, isLite, isPaused, dpr, onDecline } = useScenePerformance();
  const [lampOn, setLampOn] = useState(true);
  const [hearthOn, setHearthOn] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<RoomCameraPreset>("overview");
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

  if (!webglSupported) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-ink p-6 text-center text-ivory">
        <p className="text-sm text-muted">
          Interactive 3D room rendering is unavailable on this device.
        </p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-ink text-ivory">
      <WebGLErrorBoundary
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-ink text-sm text-muted">
            Unable to initialize 3D room scene.
          </div>
        }
      >
        <Canvas
          shadows={isLite ? false : { type: THREE.PCFShadowMap }}
          dpr={dpr}
          frameloop={isPaused ? "demand" : "always"}
          gl={{ antialias: !isLite, powerPreference: "high-performance" }}
          camera={{ position: CAMERA_PRESETS.overview.pos, fov: 46, near: 0.1, far: 120 }}
          aria-label="Interactive 3D luxury living room with ambient lighting"
        >
          <PerformanceMonitor onDecline={onDecline} />
          <RoomContent
            preset={lightingPreset}
            lampOn={lampOn}
            hearthOn={hearthOn}
            cameraPreset={cameraPreset}
            reducedMotion={reducedMotion}
            onToggleLamp={() => setLampOn((v) => !v)}
            onToggleHearth={() => setHearthOn((v) => !v)}
          />
        </Canvas>
      </WebGLErrorBoundary>

      <div className="pointer-events-none absolute inset-x-0 top-20 z-20 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="rounded-[4px] border border-ivory/15 bg-surface/90 px-3.5 py-2 backdrop-blur-md">
            <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-brass">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{title}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setLampOn((v) => !v)}
            aria-pressed={lampOn}
            className={`inline-flex h-10 items-center gap-1.5 rounded-[4px] border px-3 text-xs font-medium backdrop-blur-md transition ${
              lampOn
                ? "border-brass/60 bg-brass/20 text-ivory"
                : "border-ivory/15 bg-surface/90 text-muted hover:text-ivory"
            }`}
          >
            <LampFloor className="h-3.5 w-3.5 text-brass" />
            <span>Lamp {lampOn ? "On" : "Off"}</span>
          </button>

          <button
            type="button"
            onClick={() => setHearthOn((v) => !v)}
            aria-pressed={hearthOn}
            className={`inline-flex h-10 items-center gap-1.5 rounded-[4px] border px-3 text-xs font-medium backdrop-blur-md transition ${
              hearthOn
                ? "border-brass/60 bg-brass/20 text-ivory"
                : "border-ivory/15 bg-surface/90 text-muted hover:text-ivory"
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-brass" />
            <span>Hearth {hearthOn ? "On" : "Off"}</span>
          </button>
        </div>

        <div className="pointer-events-auto">
          <LightingSwitch />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
        <div
          role="group"
          aria-label="Room camera views"
          className="pointer-events-auto inline-flex flex-wrap gap-1 rounded-[4px] border border-ivory/15 bg-surface/90 p-1 backdrop-blur-md"
        >
          {(Object.keys(CAMERA_PRESETS) as RoomCameraPreset[]).map((key) => {
            const active = cameraPreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCameraPreset(key)}
                className={`h-9 rounded-[4px] px-3 text-xs font-medium transition ${
                  active ? "bg-brass font-bold text-ink" : "text-muted hover:text-ivory"
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            );
          })}
        </div>

        <div className="rounded-[4px] border border-ivory/15 bg-surface/90 px-3.5 py-2 text-xs text-muted backdrop-blur-md">
          Drag to orbit · Scroll to zoom · Click lamp or hearth to toggle
        </div>
      </div>
    </div>
  );
}
