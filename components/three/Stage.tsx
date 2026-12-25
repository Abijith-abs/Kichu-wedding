"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Soft studio reflections for the brass and gold (generated on the device, nothing to download). */
function Reflections({ intensity }: { intensity: number }) {
  const gl = useThree((st) => st.gl);
  const env = useMemo(() => {
    const p = new THREE.PMREMGenerator(gl);
    const tex = p.fromScene(new RoomEnvironment(), 0.04).texture;
    p.dispose();
    return tex;
  }, [gl]);
  return (
    <>
      <primitive attach="environment" object={env} />
      <ambientLight intensity={intensity * 0.35} />
    </>
  );
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** A 3D canvas that is created when it gets near the screen and stops rendering when it leaves it. */
export default function Stage({
  children,
  className,
  camera,
  light = 1,
  reflections = true,
  studio = false,
  early = false,
  maxDpr = 1.75,
  fallback = null,
}: {
  children: ReactNode;
  className?: string;
  camera: { position: [number, number, number]; fov: number };
  light?: number;
  /** Metals need reflections; turn off for scenes without any, it makes start-up faster. */
  reflections?: boolean;
  /** The scene brings its own lights, reflections and soft shadows (drawn only when it asks for them). */
  studio?: boolean;
  maxDpr?: number;
  /** Get ready shortly after the page opens, so starting up never interrupts a scroll. */
  early?: boolean;
  fallback?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  // draw a few frames off-screen first, so shaders are ready before the visitor scrolls here
  const [warm, setWarm] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const load = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px" });
    const run = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "60px" });
    const soon = early ? window.setTimeout(() => setNear(true), 1800) : 0;
    load.observe(el);
    run.observe(el);
    return () => {
      window.clearTimeout(soon);
      load.disconnect();
      run.disconnect();
    };
  }, [early]);

  return (
    <div ref={box} className={className} aria-hidden="true">
      <Guard fallback={fallback}>
        {near && (
          <Canvas
            camera={camera}
            dpr={[1, maxDpr]}
            shadows={studio ? "percentage" : false}
            // measure the layout box, not the box as tilted by the 3D card animations
            resize={{ offsetSize: true }}
            frameloop={visible || !warm ? "always" : "never"}
            onCreated={({ gl }) => {
              if (studio) {
                gl.shadowMap.autoUpdate = false;
                gl.shadowMap.needsUpdate = true;
              }
              window.setTimeout(() => setWarm(true), 500);
            }}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
            style={{ pointerEvents: "none" }}
          >
            {studio ? null : reflections ? <Reflections intensity={light} /> : <hemisphereLight args={["#ffffff", "#ffd9c9", light * 2.2]} />}
            {children}
          </Canvas>
        )}
      </Guard>
    </div>
  );
}
