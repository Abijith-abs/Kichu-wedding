import * as THREE from "three";

/** Repeatable pseudo-random number in 0..1. */
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

/** A ruffled marigold: layered rows of small petals, dark in the creases. */
export function marigoldGeometry(rows = 4, perRow = 9) {
  const pos: number[] = [];
  const col: number[] = [];
  const p = new THREE.Vector3();
  const push = (v: THREE.Vector3, shade: number) => {
    pos.push(v.x, v.y, v.z);
    col.push(shade, shade, shade);
  };
  for (let r = 0; r < rows; r++) {
    const lift = (r + 0.35) / rows; // 0 = rim, 1 = crown
    const lat = -0.35 + lift * 1.85;
    const n = Math.max(5, Math.round(perRow * (1 - lift * 0.45)));
    for (let i = 0; i < n; i++) {
      const a = ((i + (r % 2) * 0.5) / n) * Math.PI * 2;
      const w = (Math.PI / n) * 1.25;
      const at = (ang: number, la: number, rad: number) =>
        p.set(Math.cos(ang) * Math.cos(la) * rad, Math.sin(la) * rad * 0.82, Math.sin(ang) * Math.cos(la) * rad).clone();
      const root = at(a, lat - 0.5, 0.45);
      const left = at(a - w, lat, 0.94);
      const right = at(a + w, lat, 0.94);
      const tip = at(a, lat + 0.22, 1.08);
      push(root, 0.42); push(tip, 1.12); push(left, 0.86);
      push(root, 0.42); push(right, 0.86); push(tip, 1.12);
    }
  }
  // closed crown, so the middle of the flower is never hollow
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = ((i + 1) / 6) * Math.PI * 2;
    push(p.set(0, 0.8, 0).clone(), 0.7);
    push(p.set(Math.cos(b) * 0.4, 0.66, Math.sin(b) * 0.4).clone(), 0.95);
    push(p.set(Math.cos(a) * 0.4, 0.66, Math.sin(a) * 0.4).clone(), 0.95);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** One softly cupped petal. */
export function petalGeometry() {
  const g = new THREE.PlaneGeometry(1, 1.5, 6, 8);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const v = a.getY(i) / 1.5 + 0.5;
    const x = a.getX(i) * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.1 + v * 0.84)), 0.75);
    a.setXYZ(i, x, a.getY(i), x * x * 1.1 + (v - 0.5) * (v - 0.5) * 0.9);
  }
  g.computeVertexNormals();
  return g;
}
