import * as THREE from "three";
import { clamp01, rnd } from "./flowers";
import PROFILE from "./lampProfile.json";

/* Geometry of the nilavilakku and the pookalam flowers. Built on the device, nothing to download. */

export const WICKS = 5;
const TAU = Math.PI * 2;
/** Direction of each wick; one gap faces the front so no flame hides behind the finial. */
export const wickAngle = (i: number) => (i / WICKS) * TAU - Math.PI / 2 + (36 * Math.PI) / 180;
export const wickTip = (i: number) => new THREE.Vector3(Math.cos(wickAngle(i)) * 1.135, 2.87, Math.sin(wickAngle(i)) * 1.135);

type Row = number[]; // radius, height, open air, share of the flames

/** Radius of the dish edge, drawn out into five spouts. */
function spout(a: number, r: number, y: number): [number, number] {
  if (r < 0.55) return [r, y];
  let k = 0;
  for (let i = 0; i < WICKS; i++) {
    const d = Math.atan2(Math.sin(a - wickAngle(i)), Math.cos(a - wickAngle(i))) / 0.15;
    k = Math.max(k, Math.exp(-d * d));
  }
  const w = (r - 0.55) / 0.5;
  return [r + 0.2 * k * w * w, y - 0.02 * k * w];
}

const step = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Chased ornament in the metal: lotus petals on the foot, fluting on the knobs. Returns relief height 0..1. */
function relief(part: string, a: number, r: number, y: number) {
  if (part === "base" && y > 0.185 && y < 0.372) {
    const t = (y - 0.185) / 0.187; // 0 at the rim, 1 at the collar
    const petal = (n: number, shift: number, from: number, to: number) => {
      const u = (t - from) / (to - from);
      if (u <= 0 || u >= 1) return 0;
      const x = Math.abs((((a / TAU) * n + shift) % 1) - 0.5) * 2;
      const edge = 0.94 * Math.pow(Math.sin(Math.min(1, u * 1.02 + 0.16) * Math.PI * 0.94), 0.55);
      const body = step(edge, edge - 0.2, x);
      return body * (0.72 + 0.28 * Math.cos(x * Math.PI)) - 0.22 * step(0.09, 0.02, x) * body;
    };
    return Math.max(petal(24, 0, 0.02, 0.72), petal(24, 0.5, 0.3, 0.99) * 0.85);
  }
  const flutes = (c: number, h: number, n: number) => {
    const d = Math.abs(y - c) / h;
    return d < 0.66 ? step(0.66, 0.4, d) * Math.pow(Math.abs(Math.cos((a * n) / 2)), 0.6) : 0;
  };
  if (part === "stem") return flutes(0.86, 0.1, 22) + flutes(1.44, 0.12, 20) + flutes(2.15, 0.1, 18);
  if (part === "finial") return flutes(2.86, 0.085, 16);
  return 0;
}

function lathe(part: string, rows: Row[], seg: number) {
  const n = rows.length;
  const pos = new Float32Array(seg * n * 3);
  const shade = new Float32Array(seg * n * 2);
  const index: number[] = [];
  // outward direction of the outline at each point, for the relief
  const out = rows.map((_, k) => {
    const p = rows[Math.max(0, k - 1)];
    const q = rows[Math.min(n - 1, k + 1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
  });
  const depth = part === "base" ? 0.02 : 0.011;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU;
    for (let k = 0; k < n; k++) {
      let [r, y] = rows[k];
      const h = relief(part, a, r, y);
      if (part === "dish" || part === "oil") [r, y] = spout(a, r, y);
      r += out[k][0] * h * depth;
      y += out[k][1] * h * depth;
      const o = i * n + k;
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r], o * 3);
      const ornate = relief(part, a, rows[k][0], rows[k][1]) > 0 || (part === "base" && rows[k][1] > 0.185 && rows[k][1] < 0.372);
      shade.set([rows[k][2] * (ornate ? 0.5 + 0.5 * Math.min(1, h * 1.6) : 1), rows[k][3]], o * 2);
    }
  }
  for (let i = 0; i < seg; i++) {
    const a = i * n;
    const b = ((i + 1) % seg) * n;
    for (let k = 0; k < n - 1; k++) index.push(a + k, a + k + 1, b + k, b + k, a + k + 1, b + k + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aShade", new THREE.BufferAttribute(shade, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function lampGeometries(lite: boolean) {
  const p = PROFILE.parts as Record<string, Row[]>;
  const k = lite ? 0.66 : 1;
  const seg = (n: number) => Math.round((n * k) / 8) * 8;
  return [
    lathe("base", p.base, seg(480)),
    lathe("stem", p.stem, seg(264)),
    lathe("dish", p.dish, seg(400)),
    lathe("finial", p.finial, seg(192)),
  ];
}

export const oilGeometry = () =>
  lathe("oil", [[0.952, 2.702, 1, 1], [0.8, 2.7, 1, 1], [0.6, 2.7, 1, 1], [0.35, 2.7, 0.9, 0.9], [0.15, 2.7, 0.6, 0.8]], 200);

/** Beaded borders: [count, radius, height, bead size]. */
export const BEADS: [number, number, number, number][] = [
  [96, 0.935, 0.168, 0.017],
  [48, 0.478, 0.468, 0.015],
  [26, 0.187, 1.283, 0.013],
  [26, 0.178, 2.012, 0.013],
];

/** Light reaching the ground around the lamp, by distance (0..6.5): open air, share of the flames. */
export function floorShade() {
  const data = new Uint8Array(PROFILE.floor.length * 4);
  PROFILE.floor.forEach(([ao, vis], i) => data.set([ao * 255, Math.min(1, vis / 0.6) * 255, 0, 255], i * 4));
  const t = new THREE.DataTexture(data, PROFILE.floor.length, 1);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/* ───────── flowers ───────── */

type Petals = { rows: number; per: number; len: number; wid: number; frill: number; dome: number };
export const KINDS: Record<string, { petals: Petals; deep: number[]; mid: number[]; tip: number[] }> = {
  orange: { petals: { rows: 8, per: 21, len: 0.72, wid: 0.19, frill: 0.07, dome: 0.8 }, deep: [0.2, 0.018, 0.001], mid: [0.78, 0.13, 0.004], tip: [1, 0.29, 0.02] },
  yellow: { petals: { rows: 8, per: 21, len: 0.72, wid: 0.19, frill: 0.07, dome: 0.8 }, deep: [0.32, 0.075, 0.001], mid: [0.88, 0.4, 0.008], tip: [1, 0.62, 0.05] },
  white: { petals: { rows: 6, per: 22, len: 0.8, wid: 0.1, frill: 0.02, dome: 0.62 }, deep: [0.46, 0.38, 0.16], mid: [0.88, 0.8, 0.62], tip: [1, 0.95, 0.84] },
  red: { petals: { rows: 6, per: 12, len: 0.78, wid: 0.31, frill: 0.035, dome: 0.82 }, deep: [0.06, 0.001, 0.004], mid: [0.36, 0.005, 0.02], tip: [0.66, 0.024, 0.06] },
};

/** One flower of layered, curling petals. aPetal = [root to tip, shading in the creases]. */
export function flowerGeometry(kind: string, seed: number, lite: boolean) {
  const { rows, per, len, wid, frill, dome } = KINDS[kind].petals;
  const R = lite ? rows - 2 : rows;
  const U = lite ? 2 : 3;
  const V = 2;
  let s = seed * 97 + kind.length * 13;
  const rand = (a: number, b: number) => a + (b - a) * rnd(++s);
  const pos: number[] = [];
  const pet: number[] = [];
  const idx: number[] = [];
  const out = new THREE.Vector3();
  const side = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const v = new THREE.Vector3();
  let far = 0;
  for (let r = 0; r < R; r++) {
    const u = r / (R - 1);
    const lat = -0.25 + (Math.PI / 2 + 0.12) * Math.pow(u, 0.9);
    const n = Math.max(4, Math.round(per * (lite ? 0.8 : 1) * (Math.cos(Math.max(0, lat)) * 0.88 + 0.12)));
    for (let i = 0; i < n; i++) {
      const a = ((i + rnd(++s) * 0.55 + r * 0.5) / n) * TAU;
      const L = len * (1 - 0.42 * u) * rand(0.84, 1.14);
      const W = wid * (lite ? 1.25 : 1) * (1 - 0.3 * u) * rand(0.84, 1.18);
      const la = lat + rand(-0.09, 0.09);
      out.set(Math.cos(a) * Math.cos(la), Math.sin(la) * dome, Math.sin(a) * Math.cos(la));
      side.set(-Math.sin(a), 0, Math.cos(a));
      nrm.crossVectors(out, side).normalize();
      const ph = rand(0, 9);
      const bend = rand(0.12, 0.36) * (1 - u * 0.6);
      const base = pos.length / 3;
      for (let iu = 0; iu <= U; iu++) {
        const t = iu / U;
        for (let iv = 0; iv <= V; iv++) {
          const q = (iv / V) * 2 - 1;
          const w = W * Math.pow(Math.sin(Math.min(1, t * 1.0 + 0.14) * Math.PI * 0.68), 0.8);
          const lift = frill * t * t * Math.sin(q * 5.2 + ph) + (1 - q * q) * w * 0.32 - bend * t * t * L * 0.5;
          v.copy(out).multiplyScalar(0.3 + t * L).addScaledVector(side, q * w).addScaledVector(nrm, lift);
          v.y -= bend * t * t * L * 0.35;
          pos.push(v.x, v.y, v.z);
          far = Math.max(far, v.length());
          // the roots sit deep between their neighbours; lower rows see less sky
          const open = Math.pow(t, 1.15) * (0.55 + 0.45 * Math.min(1, u * 1.6 + 0.12));
          pet.push(clamp01(0.08 + 0.68 * t + 0.22 * u * t + rand(-0.05, 0.05)), 0.12 + 0.88 * open);
        }
      }
      for (let iu = 0; iu < U; iu++)
        for (let iv = 0; iv < V; iv++) {
          const k = base + iu * (V + 1) + iv;
          idx.push(k, k + 1, k + V + 1, k + 1, k + V + 2, k + V + 1);
        }
    }
  }
  // a small dark heart, so nothing shows through between the innermost petals
  const heart = pos.length / 3;
  for (let i = 0; i <= 3; i++)
    for (let j = 0; j < 7; j++) {
      const la = (i / 3) * (Math.PI / 2 + 0.5) - 0.5;
      const a = (j / 7) * TAU;
      pos.push(Math.cos(a) * Math.cos(la) * 0.4, Math.sin(la) * dome * 0.46, Math.sin(a) * Math.cos(la) * 0.4);
      pet.push(0.3, 0.42);
      if (i < 3) {
        const k = heart + i * 7 + j;
        const n = heart + i * 7 + ((j + 1) % 7);
        idx.push(k, k + 7, n, n, k + 7, n + 7);
      }
    }
  return finish(pos, pet, idx, 1 / far);
}

export function leafGeometry() {
  const pos: number[] = [];
  const pet: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= 6; i++) {
    const s = i / 6;
    const w = 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.93 + 0.05)), 0.9);
    for (let j = 0; j <= 2; j++) {
      const q = j - 1;
      pos.push(s * 1.1, 0.1 * Math.abs(q) * Math.sin(s * 3) + 0.16 * Math.sin(s * 2.6), q * w);
      pet.push(0.3 + 0.4 * (1 - Math.abs(q)) + 0.25 * s, 0.6 + 0.4 * s);
    }
  }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const k = i * 3 + j;
    idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
  }
  return finish(pos, pet, idx, 1);
}

export function loosePetalGeometry() {
  const pos: number[] = [];
  const pet: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 2; j++) {
      const s = i / 4;
      const q = j - 1;
      pos.push(s, 0.16 * s * s + 0.18 * q * q * s, q * 0.36 * Math.sin(Math.PI * Math.min(1, s * 0.8 + 0.12)));
      pet.push(0.3 + 0.6 * s, 0.9);
    }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const k = i * 3 + j;
    idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
  }
  return finish(pos, pet, idx, 1);
}

function finish(pos: number[], pet: number[], idx: number[], k: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * k), 3));
  g.setAttribute("aPetal", new THREE.Float32BufferAttribute(pet, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ───────── arrangement ───────── */

/** Rings from the lamp outwards: radius, kind, flower size. */
export const RINGS: [number, string, number][] = [
  [1.3, "white", 0.125], [1.49, "white", 0.13], [1.72, "yellow", 0.155], [1.96, "yellow", 0.16], [2.2, "orange", 0.165],
  [2.45, "orange", 0.17], [2.69, "red", 0.155], [2.91, "red", 0.16], [3.13, "white", 0.14], [3.34, "white", 0.14],
  [3.58, "yellow", 0.175], [3.86, "orange", 0.19], [4.14, "leaf", 0.25],
];
export type Bloom = { kind: string; variant: number; matrix: THREE.Matrix4; delay: number; seed: number };

export function arrange(): Bloom[] {
  const list: Bloom[] = [];
  const o = new THREE.Object3D();
  let s = 5;
  const rand = (a: number, b: number) => a + (b - a) * rnd(++s);
  RINGS.forEach(([radius, kind, size], ring) => {
    const leaf = kind === "leaf";
    const n = Math.floor((TAU * radius) / (size * (leaf ? 0.62 : 1.66)));
    for (let i = 0; i < n; i++) {
      const a = ((i + (ring % 2) * 0.5 + rand(-0.17, 0.17)) / n) * TAU;
      const r = radius + rand(-0.045, 0.045) + (Math.cos(a * 10) * 0.13 * Math.max(0, ring - 7)) / 4;
      const sz = size * rand(0.88, 1.2);
      o.position.set(Math.cos(a) * r, sz * (leaf ? 0.05 : 0.34) + rand(0, 0.05), Math.sin(a) * r);
      if (leaf) o.rotation.set(rand(-0.3, 0.3), -a + rand(-0.45, 0.45), rand(-0.05, 0.25), "YXZ");
      else o.rotation.set(rand(-0.42, 0.42), rand(0, TAU), rand(-0.42, 0.42), "YXZ");
      o.scale.set(sz, sz * rand(0.9, 1.15), sz);
      o.updateMatrix();
      list.push({ kind, variant: Math.floor(rand(0, 2.999)), matrix: o.matrix.clone(), delay: (ring - 2) * 0.072 + (Math.abs(Math.sin(a / 2 + 0.6)) * 0.05), seed: rnd(++s) });
    }
  });
  for (let i = 0; i < 170; i++) {
    const a = rand(0, TAU);
    const r = 4.45 + Math.pow(rnd(++s), 2) * 1.9;
    o.position.set(Math.cos(a) * r, 0.014, Math.sin(a) * r);
    o.rotation.set(rand(-0.25, 0.25), rand(0, TAU), rand(-0.2, 0.2), "YXZ");
    o.scale.setScalar(rand(0.08, 0.15));
    o.updateMatrix();
    list.push({ kind: ["looseOrange", "looseYellow", "looseRed"][i % 3], variant: 0, matrix: o.matrix.clone(), delay: 0.72 + rand(0, 0.1), seed: rnd(++s) });
  }
  return list;
}
