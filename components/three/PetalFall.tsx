"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import Stage from "./Stage";
import { petalGeometry, rnd } from "./flowers";

const COLORS = ["#d8416f", "#f08aa6", "#c21d45", "#f3b04c", "#f7c9d2"];
const dummy = new THREE.Object3D();
const tint = new THREE.Color();

function Petals({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => petalGeometry(), []);
  useFrame(({ clock, viewport, pointer }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    const H = viewport.height + 3;
    for (let i = 0; i < count; i++) {
      const z = -3 + rnd(i + 5) * 6;
      const speed = 0.28 + rnd(i + 9) * 0.4;
      const y = H / 2 - ((t * speed + rnd(i + 2) * H) % H);
      const x = (rnd(i) - 0.5) * viewport.width * 1.15 + Math.sin(t * 0.5 + i) * 0.55 + pointer.x * (z + 4) * 0.1;
      dummy.position.set(x, y, z);
      dummy.rotation.set(t * (0.4 + rnd(i + 3) * 0.7) + i, t * 0.45 + i * 2, Math.sin(t * 0.8 + i) * 0.9);
      dummy.scale.setScalar(0.11 + rnd(i + 7) * 0.13);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (!mesh.userData.painted) mesh.setColorAt(i, tint.set(COLORS[i % COLORS.length]));
    }
    mesh.userData.painted = true;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.55} />
    </instancedMesh>
  );
}

export default function PetalFall({ className, count = 46 }: { className?: string; count?: number }) {
  return (
    <Stage className={className} camera={{ position: [0, 0, 10], fov: 42 }} reflections={false}>
      <directionalLight position={[4, 6, 6]} intensity={1.6} color="#fff1dc" />
      <Petals count={count} />
    </Stage>
  );
}
