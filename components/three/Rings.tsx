"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import Stage from "./Stage";
import { rnd } from "./flowers";

function Band() {
  // comfort-fit wedding band: a rounded profile swept around the finger
  const geo = useMemo(() => {
    const pts = Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2;
      return new THREE.Vector2(1 + Math.cos(a) * 0.085, Math.sin(a) * 0.17);
    });
    return new THREE.LatheGeometry(pts, 128);
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color="#e2a63f" metalness={1} roughness={0.16} envMapIntensity={1.35} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Pair() {
  const g = useRef<THREE.Group>(null);
  const gem = useRef<THREE.Mesh>(null);
  const dust = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }) => {
    const t = clock.elapsedTime;
    if (g.current) {
      g.current.rotation.set(0.18 + Math.sin(t * 0.6) * 0.1 - pointer.y * 0.2, -0.3 + Math.sin(t * 0.45) * 0.4 + pointer.x * 0.4, 0);
      g.current.position.y = Math.sin(t * 0.9) * 0.06;
    }
    if (gem.current) gem.current.rotation.y = t * 0.6;
    dust.current?.children.forEach((c, i) => c.scale.setScalar(Math.max(0.001, Math.sin(t * (1 + rnd(i)) + i * 2) * 0.05)));
  });
  return (
    <>
      <group ref={g}>
        <group position={[-0.5, -0.05, 0]} rotation={[0, -0.35, 0.12]}>
          <group rotation={[Math.PI / 2, 0, 0]}>
            <Band />
          </group>
        </group>
        <group position={[0.5, 0, 0]} rotation={[0, 0.95, -0.12]}>
          <group rotation={[Math.PI / 2, 0, 0]}>
            <Band />
          </group>
          <mesh ref={gem} position={[0, 1.2, 0]}>
            <octahedronGeometry args={[0.17, 0]} />
            <meshStandardMaterial color="#ffffff" metalness={0.25} roughness={0.02} envMapIntensity={2.4} flatShading />
          </mesh>
        </group>
      </group>
      <group ref={dust}>
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} position={[(rnd(i) - 0.5) * 5, (rnd(i + 20) - 0.5) * 2.6, rnd(i + 40) - 0.5]}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#e0a93f" />
          </mesh>
        ))}
      </group>
    </>
  );
}

export default function Rings({ className }: { className?: string }) {
  return (
    <Stage early className={className} camera={{ position: [0, 0.08, 5.2], fov: 32 }}>
      <directionalLight position={[3, 4, 5]} intensity={2.4} color="#fff3dd" />
      <directionalLight position={[-4, -1, 3]} intensity={0.9} color="#ffb98a" />
      <Pair />
    </Stage>
  );
}
