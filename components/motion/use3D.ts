"use client";

import { useSyncExternalStore } from "react";

let cached: boolean | null = null;

function detect() {
  if (cached !== null) return cached;
  try {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = document.createElement("canvas").getContext("webgl2");
    cached = !calm && !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

const never = () => () => {};

/** True when the visitor's device can show the 3D scenes and has not asked for reduced motion. */
export const use3D = () => useSyncExternalStore(never, detect, () => false);
