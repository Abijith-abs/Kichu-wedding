"use client";

import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import Stage from "./Stage";

const vert = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const frag = `
uniform sampler2D uMap,uDepth; uniform vec2 uMove,uCover; varying vec2 vUv;
void main(){
  vec2 uv=(vUv-.5)*uCover*.93+.5; vec2 p=uv;
  for(int i=0;i<6;i++){ p=uv-uMove*(texture2D(uDepth,p).r-.55); }
  gl_FragColor=texture2D(uMap,clamp(p,.001,.999));
  #include <colorspace_fragment>
}`;

function Plane({ src, depth }: { src: string; depth: string }) {
  const [map, dep] = useLoader(THREE.TextureLoader, [src, depth]);
  const size = useThree((st) => st.size);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => {
    const photo = map.clone();
    photo.colorSpace = THREE.SRGBColorSpace;
    return {
      uMap: { value: photo },
      uDepth: { value: dep },
      uMove: { value: new THREE.Vector2() },
      uCover: { value: new THREE.Vector2(1, 1) },
    };
  }, [map, dep]);
  useFrame(({ clock, pointer }) => {
    const u = mat.current?.uniforms;
    if (!u) return;
    const t = clock.elapsedTime;
    u.uMove.value.x += (Math.sin(t * 0.7) * 0.018 + pointer.x * 0.016 - u.uMove.value.x) * 0.06;
    u.uMove.value.y += (Math.cos(t * 0.55) * 0.009 + pointer.y * 0.01 - u.uMove.value.y) * 0.06;
    const img = map.image as HTMLImageElement;
    const k = size.width / size.height / (img.width / img.height);
    u.uCover.value.set(Math.min(1, k), Math.min(1, 1 / k));
  });
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} depthTest={false} />
    </mesh>
  );
}

/** A still photo with real parallax between the couple and the background. */
export default function DepthPhoto({ src, depth, className }: { src: string; depth: string; className?: string }) {
  return (
    <Stage className={className} camera={{ position: [0, 0, 1], fov: 50 }}>
      <Suspense fallback={null}>
        <Plane src={src} depth={depth} />
      </Suspense>
    </Stage>
  );
}
