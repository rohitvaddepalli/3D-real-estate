"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LightingPreset } from "@/lib/store";

const PRESETS: Record<
  LightingPreset,
  {
    zenith: THREE.Color;
    mid: THREE.Color;
    horizon: THREE.Color;
    fog: THREE.Color;
    sunColor: THREE.Color;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: THREE.Color;
    hemiGround: THREE.Color;
    hemiIntensity: number;
    cloudTint: THREE.Color;
    starAlpha: number;
    moonAlpha: number;
  }
> = {
  day: {
    zenith: new THREE.Color("#2E6BB5"),
    mid: new THREE.Color("#84B9E8"),
    horizon: new THREE.Color("#E7EDF2"),
    fog: new THREE.Color("#CFE0EE"),
    sunColor: new THREE.Color("#FFFDF5"),
    sunIntensity: 2.4,
    sunPos: [70, 95, 60],
    hemiSky: new THREE.Color("#CBE0F5"),
    hemiGround: new THREE.Color("#2B343D"),
    hemiIntensity: 0.85,
    cloudTint: new THREE.Color("#FFFFFF"),
    starAlpha: 0.0,
    moonAlpha: 0.0,
  },
  sunset: {
    zenith: new THREE.Color("#1D335B"),
    mid: new THREE.Color("#7E5470"),
    horizon: new THREE.Color("#F2A35E"),
    fog: new THREE.Color("#5A4958"),
    sunColor: new THREE.Color("#FFBA7A"),
    sunIntensity: 2.2,
    sunPos: [-95, 28, -55],
    hemiSky: new THREE.Color("#9C7B96"),
    hemiGround: new THREE.Color("#1E2430"),
    hemiIntensity: 0.78,
    cloudTint: new THREE.Color("#FFD2A6"),
    starAlpha: 0.15,
    moonAlpha: 0.2,
  },
  night: {
    zenith: new THREE.Color("#060B18"),
    mid: new THREE.Color("#101D38"),
    horizon: new THREE.Color("#223456"),
    fog: new THREE.Color("#0F1A30"),
    sunColor: new THREE.Color("#A6C0FF"),
    sunIntensity: 0.85,
    sunPos: [-70, 68, -95],
    hemiSky: new THREE.Color("#2E4673"),
    hemiGround: new THREE.Color("#0B111C"),
    hemiIntensity: 0.65,
    cloudTint: new THREE.Color("#233454"),
    starAlpha: 1.0,
    moonAlpha: 1.0,
  },
};

const SKY_VERTEX = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT = `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uCloudTint;
  uniform float uStarAlpha;
  uniform float uMoonAlpha;
  uniform float uTime;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, -0.1, 1.0);

    float t1 = smoothstep(-0.02, 0.24, h);
    float t2 = smoothstep(0.24, 0.82, h);
    vec3 col = mix(uHorizon, uMid, t1);
    col = mix(col, uZenith, t2);

    // Sun disc + warm atmospheric glow (day & sunset)
    float sunFactor = 1.0 - uMoonAlpha;
    if (sunFactor > 0.01) {
      float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
      float sunHalo = pow(sunDot, 12.0) * 0.42;
      float sunDisc = smoothstep(0.9985, 0.9996, sunDot) * 1.4;
      col += uCloudTint * (sunHalo + sunDisc) * smoothstep(-0.05, 0.12, h) * sunFactor;
    }

    // Luminous Half Moon + soft silver-blue halo (night & dusk)
    if (uMoonAlpha > 0.01 && dir.y > 0.0) {
      vec3 mDir = normalize(uMoonDir);
      vec3 mRight = normalize(cross(vec3(0.0, 1.0, 0.0), mDir));
      vec3 mUp = cross(mDir, mRight);

      float moonDot = dot(dir, mDir);
      float halo = pow(max(moonDot, 0.0), 28.0) * 0.35 * uMoonAlpha;
      col += vec3(0.62, 0.76, 1.0) * halo;

      // Project onto moon plane for crisp half-moon mask
      float px = dot(dir - mDir, mRight);
      float py = dot(dir - mDir, mUp);
      float r = length(vec2(px, py));
      float radius = 0.036;
      if (moonDot > 0.0 && r < radius) {
        float disc = smoothstep(radius, radius - 0.0025, r);
        // Half-moon cut (lit right half with soft terminator)
        float halfCut = smoothstep(-0.003, 0.004, px + py * 0.18);
        float moonSurface = 0.85 + 0.15 * noise(vec2(px, py) * 90.0);
        col = mix(col, vec3(0.92, 0.95, 1.0) * moonSurface, disc * halfCut * uMoonAlpha);
      }
    }

    // Crisp pinpoint stars using spherical coordinates
    if (uStarAlpha > 0.01 && dir.y > 0.04) {
      float az = atan(dir.z, dir.x);
      float el = asin(clamp(dir.y, -1.0, 1.0));
      vec2 starGrid = vec2(az * 95.0, el * 95.0);
      vec2 cell = floor(starGrid);
      vec2 local = fract(starGrid) - 0.5;
      float rnd = hash(cell);
      if (rnd > 0.968) {
        float dist = length(local);
        float twinkle = 0.75 + 0.25 * sin(uTime * 1.5 + rnd * 60.0);
        float star = smoothstep(0.14, 0.02, dist) * twinkle * uStarAlpha * smoothstep(0.04, 0.25, dir.y);
        col += vec3(0.85, 0.92, 1.0) * star;
      }
    }

    // Soft wispy procedural clouds
    if (dir.y > 0.02) {
      vec2 uv = dir.xz / (dir.y + 0.18) * 1.35 + vec2(uTime * 0.008, uTime * 0.003);
      float n = fbm(uv);
      float cloudMask = smoothstep(0.48, 0.78, n) * smoothstep(0.02, 0.18, dir.y) * (0.5 - 0.22 * uMoonAlpha);
      col = mix(col, uCloudTint, cloudMask);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function Lights({
  preset,
  reducedMotion,
}: {
  preset: LightingPreset;
  reducedMotion: boolean;
}) {
  const fogRef = useRef<THREE.Fog>(null);
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const targetVec = useRef(new THREE.Vector3());
  const elapsedRef = useRef(0);

  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: PRESETS[preset].zenith.clone() },
      uMid: { value: PRESETS[preset].mid.clone() },
      uHorizon: { value: PRESETS[preset].horizon.clone() },
      uSunDir: { value: new THREE.Vector3(...PRESETS[preset].sunPos).normalize() },
      uMoonDir: { value: new THREE.Vector3(-0.42, 0.36, -0.83).normalize() },
      uCloudTint: { value: PRESETS[preset].cloudTint.clone() },
      uStarAlpha: { value: PRESETS[preset].starAlpha },
      uMoonAlpha: { value: PRESETS[preset].moonAlpha },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((_, delta) => {
    const uniforms = skyMatRef.current?.uniforms;
    if (uniforms && !reducedMotion) {
      elapsedRef.current += delta;
      uniforms.uTime.value = elapsedRef.current;
    }

    const target = PRESETS[preset];
    const alpha = reducedMotion ? 1 : Math.min(1, delta * 2.2);

    if (
      uniforms &&
      Math.abs((uniforms.uZenith.value as THREE.Color).r - target.zenith.r) < 0.001 &&
      Math.abs((uniforms.uHorizon.value as THREE.Color).r - target.horizon.r) < 0.001 &&
      dirLightRef.current &&
      Math.abs(dirLightRef.current.intensity - target.sunIntensity) < 0.005
    ) {
      return;
    }

    if (uniforms) {
      (uniforms.uZenith.value as THREE.Color).lerp(target.zenith, alpha);
      (uniforms.uMid.value as THREE.Color).lerp(target.mid, alpha);
      (uniforms.uHorizon.value as THREE.Color).lerp(target.horizon, alpha);
      (uniforms.uCloudTint.value as THREE.Color).lerp(target.cloudTint, alpha);
      uniforms.uStarAlpha.value = THREE.MathUtils.lerp(
        uniforms.uStarAlpha.value as number,
        target.starAlpha,
        alpha
      );
      uniforms.uMoonAlpha.value = THREE.MathUtils.lerp(
        uniforms.uMoonAlpha.value as number,
        target.moonAlpha,
        alpha
      );

      targetVec.current.set(...target.sunPos).normalize();
      (uniforms.uSunDir.value as THREE.Vector3).lerp(targetVec.current, alpha);
    }

    if (fogRef.current) {
      fogRef.current.color.lerp(target.fog, alpha);
    }

    if (dirLightRef.current) {
      dirLightRef.current.color.lerp(target.sunColor, alpha);
      dirLightRef.current.intensity = THREE.MathUtils.lerp(
        dirLightRef.current.intensity,
        target.sunIntensity,
        alpha
      );
      targetVec.current.set(...target.sunPos);
      dirLightRef.current.position.lerp(targetVec.current, alpha);
    }

    if (hemiRef.current) {
      hemiRef.current.color.lerp(target.hemiSky, alpha);
      hemiRef.current.groundColor.lerp(target.hemiGround, alpha);
      hemiRef.current.intensity = THREE.MathUtils.lerp(
        hemiRef.current.intensity,
        target.hemiIntensity,
        alpha
      );
    }
  });

  const initial = PRESETS[preset];

  return (
    <>
      <fog ref={fogRef} attach="fog" args={[initial.fog.getStyle(), 160, 420]} />

      <mesh>
        <sphereGeometry args={[340, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={SKY_VERTEX}
          fragmentShader={SKY_FRAGMENT}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      <hemisphereLight
        ref={hemiRef}
        args={[initial.hemiSky, initial.hemiGround, initial.hemiIntensity]}
      />

      <directionalLight
        ref={dirLightRef}
        position={initial.sunPos}
        color={initial.sunColor}
        intensity={initial.sunIntensity}
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-near={10}
        shadow-camera-far={280}
        shadow-camera-left={-85}
        shadow-camera-right={85}
        shadow-camera-top={95}
        shadow-camera-bottom={-30}
        shadow-bias={-0.0005}
      />
    </>
  );
}
