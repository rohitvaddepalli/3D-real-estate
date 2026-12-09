"use client";

import { Suspense, useEffect, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function PanoramaSphere({
  url,
  onLoaded,
  scrollAzimuthRef,
  isDragging,
}: {
  url: string;
  onLoaded: () => void;
  scrollAzimuthRef?: MutableRefObject<number>;
  isDragging: boolean;
}) {
  const texture = useLoader(THREE.TextureLoader, url);
  const meshRef = useRef<THREE.Mesh>(null);
  const autoAngleRef = useRef(0);

  useEffect(() => {
    onLoaded();
    return () => {
      texture.dispose();
    };
  }, [texture, onLoaded]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    if (!isDragging) {
      autoAngleRef.current += delta * 0.18;
    }
    const scrollAngle = scrollAzimuthRef?.current ?? 0;
    const targetY = autoAngleRef.current + scrollAngle;
    meshRef.current.rotation.y = THREE.MathUtils.lerp(
      meshRef.current.rotation.y,
      targetY,
      Math.min(1, delta * 8)
    );
  });

  return (
    <mesh ref={meshRef} scale={[-1, 1, 1]}>
      <sphereGeometry args={[50, 64, 40]} />
      <meshBasicMaterial
        map={texture}
        map-colorSpace={THREE.SRGBColorSpace}
        side={THREE.BackSide}
        toneMapped={false}
      />
    </mesh>
  );
}

export default function Panorama({
  url,
  onLoaded,
  scrollAzimuthRef,
}: {
  url: string;
  onLoaded: () => void;
  scrollAzimuthRef?: MutableRefObject<number>;
}) {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 0.1], fov: 56 }}
      style={{ touchAction: "pan-y" }}
      aria-label="360 degree equirectangular room panorama"
    >
      <Suspense fallback={null}>
        <PanoramaSphere
          key={url}
          url={url}
          onLoaded={onLoaded}
          scrollAzimuthRef={scrollAzimuthRef}
          isDragging={isDragging}
        />
      </Suspense>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        rotateSpeed={-0.35}
        enableDamping
        dampingFactor={0.08}
        onStart={() => setIsDragging(true)}
        onEnd={() => setIsDragging(false)}
      />
    </Canvas>
  );
}
