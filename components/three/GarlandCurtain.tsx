"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import Stage from "./Stage";
import { rnd, smooth } from "./flowers";
import { KINDS, flowerGeometry, leafGeometry } from "./lampModel";

const dummy = new THREE.Object3D();
const STEP = 0.335;
const STRINGS = ["orange", "yellow", "white", "orange", "yellow", "red"];
/** What hangs at place j of string i: mostly one flower per string, with leaves and a contrasting bloom between. */
const kindAt = (i: number, j: number) => {
  const own = STRINGS[i % STRINGS.length];
  const place = (j + i * 5) % 12;
  if (place === 11) return "leaf";
  if (place === 5 && own !== "orange") return "orange";
  if (place === 5) return "yellow";
  return own;
};
/** Jasmine white for daylight; the one in the lamp scene is tuned for candlelight. */
const WHITE = { deep: [0.62, 0.56, 0.3], mid: [0.95, 0.9, 0.76], tip: [1, 0.98, 0.92] };
const GREEN = { deep: [0.008, 0.035, 0.004], mid: [0.05, 0.17, 0.016], tip: [0.16, 0.33, 0.05] };

/** Fresh petals: coloured root to tip, dark in the creases, glowing a little where light passes through. */
function petalMaterial(kind: { deep: number[]; mid: number[]; tip: number[] }) {
  const own = { uDeep: { value: new THREE.Vector3(...kind.deep) }, uMid: { value: new THREE.Vector3(...kind.mid) }, uTip: { value: new THREE.Vector3(...kind.tip) } };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, own);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aPetal; attribute float aSeed; varying vec3 vPet; varying vec3 vOut;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvPet=vec3(aPetal,aSeed); vOut=mat3(instanceMatrix)*transformed/max(.0001,length(instanceMatrix[0].xyz));");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPet; varying vec3 vOut; uniform vec3 uDeep,uMid,uTip;")
      .replace("#include <color_fragment>", `
        vec3 pc=vPet.x<.5?mix(uDeep,uMid,vPet.x*2.):mix(uMid,uTip,vPet.x*2.-1.);
        pc*=(.80+.34*vPet.z)*vec3(1.,.92+.16*fract(vPet.z*7.),1.);
        diffuseColor.rgb=pc;`)
      .replace("#include <opaque_fragment>", `
        // the whole bloom is round: lit from the upper left, shaded underneath and where the next flower touches it
        float ball=dot(normalize(vOut+vec3(0.,0.,.25)),normalize(vec3(-.45,.75,.6)))*.5+.5;
        float touching=1.-.5*smoothstep(.45,1.,abs(vOut.y));
        float shade=mix(.26,1.,vPet.y)*mix(.55,1.14,ball)*touching;
        outgoingLight=outgoingLight*shade+pc*pc*vPet.y*(.13+.2*ball);
        #include <opaque_fragment>`);
  };
  return m;
}

/** Four mango leaves round the string. */
function leafCluster() {
  const leaves = [0.3, 1.9, 3.4, 5.0].map((a, i) => leafGeometry().rotateZ(-0.55 - i * 0.12).rotateY(a));
  const g = mergeGeometries(leaves)!;
  leaves.forEach((l) => l.dispose());
  return g;
}

/** All flowers of the curtain, one draw call per kind, plus the soft shadows they cast on the page behind. */
function makeGarlands(strings: number, per: number) {
  const group = new THREE.Group();
  const slots: { mesh: number; at: number }[] = [];
  const seeds: number[][] = [];
  const names: string[] = [];
  for (let i = 0; i < strings; i++)
    for (let j = 0; j < per; j++) {
      const kind = kindAt(i, j);
      const name = kind === "leaf" ? kind : `${kind}:${Math.floor(rnd(i * 31 + j * 7) * 2.999)}`;
      let mesh = names.indexOf(name);
      if (mesh < 0) {
        mesh = names.push(name) - 1;
        seeds.push([]);
      }
      slots.push({ mesh, at: seeds[mesh].push(rnd(i * 17 + j * 3)) - 1 });
    }
  const lite = strings * per > 620; // many small flowers on a wide screen need less detail each
  const mats = new Map<string, THREE.Material>();
  names.forEach((name, n) => {
    const [kind, variant] = name.split(":");
    const geo = kind === "leaf" ? leafCluster() : flowerGeometry(kind, Number(variant) + 5, lite);
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(seeds[n]), 1));
    if (!mats.has(kind)) mats.set(kind, petalMaterial(kind === "leaf" ? GREEN : kind === "white" ? WHITE : KINDS[kind]));
    const mesh = new THREE.InstancedMesh(geo, mats.get(kind)!, seeds[n].length);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
  });
  const shadow = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: "varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
      fragmentShader: "varying vec2 v; void main(){ float r=length(v); gl_FragColor=vec4(.24,.10,.04,.20*smoothstep(1.,.25,r)); }",
    }),
    strings * per
  );
  shadow.frustumCulled = false;
  shadow.renderOrder = -1;
  group.add(shadow);
  return { group, slots };
}

/** What the garlands do once the invitation opens: frame the page, become a toran across the top, or leave. */
export type GarlandMode = "frame" | "toran" | "leave";
/** Width in px of the open page in "frame" mode; matches .main in design3.module.css. */
const pageWidth = (screen: number) => Math.min(980, screen - 120);

function Curtain({ away, mode }: { away: boolean; mode: GarlandMode }) {
  const { width, height } = useThree((st) => st.viewport);
  const screen = useThree((st) => st.size.width);
  const start = useRef<number | null>(null);
  const leave = useRef(0);
  const strings = Math.max(8, Math.round(width / 0.62));
  const per = Math.ceil((height + 1.4) / STEP);
  const garlands = useMemo(() => makeGarlands(strings, per), [strings, per]);
  const live = useRef(garlands);
  useEffect(() => {
    live.current = garlands;
    return () =>
      garlands.group.children.forEach((c) => {
        const m = c as THREE.InstancedMesh;
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
        m.dispose();
      });
  }, [garlands]);

  useFrame(({ clock, pointer }, dt) => {
    const { group, slots } = live.current;
    if (slots.length !== strings * per) return;
    const meshes = group.children as THREE.InstancedMesh[];
    const shadow = meshes[meshes.length - 1];
    const now = clock.elapsedTime;
    if (start.current === null) start.current = now;
    const t = now - start.current;
    leave.current += ((away ? 1 : 0) - leave.current) * Math.min(1, dt * 1.6);

    // The invitation is a 9:16 column in the middle: gather the strings beside it.
    const column = Math.min(width, height * 0.5625);
    const free = (width - column) / 2;
    const roomy = free > 1.2;
    const gather = roomy ? free * 0.86 : 0.62;
    const gone = leave.current;
    const margin = (width * (1 - pageWidth(screen) / screen)) / 2;
    const fit = Math.max(1, Math.round(margin / 0.5)); // strings that fit beside the open page
    let k = 0;
    for (let i = 0; i < strings; i++) {
      const u = (i + 0.5) / strings;
      const side = u < 0.5 ? -1 : 1;
      const fromEdge = side < 0 ? u * 2 : (1 - u) * 2; // 0 at the edge, 1 in the middle
      const closed = (u - 0.5) * width;
      const nth = side < 0 ? i : strings - 1 - i;
      const parted = side * (width / 2 - fromEdge * gather);
      const after =
        mode === "frame" ? side * (width / 2 - ((nth + 0.5) / fit) * margin * 0.94) : mode === "toran" ? closed : parted + side * 1.6;
      const open = parted + (after - parted) * gone;
      const spare = mode === "frame" && nth >= fit ? 1 - gone : 1;
      const z = (rnd(i + 40) - 0.5) * 0.7;
      // longest at the screen edge, shortest beside the invitation, like a draped doorway
      const draped = Math.round(per * (roomy ? 1.08 - fromEdge * 0.8 : 0.95 - fromEdge * 0.6) - rnd(i + 90) * 2);
      const swag = 1.6 + Math.abs(Math.cos(u * Math.PI * 3)) * 3.4;
      const len = mode === "toran" ? draped + (swag - draped) * gone : mode === "frame" ? draped + (per * (0.98 - (nth / fit) * 0.45) - draped) * gone : draped;
      for (let j = 0; j < per; j++, k++) {
        const hang = j / per;
        // flowers lower down follow later, so each string trails like a real garland
        const o = smooth((t - 0.9 - hang * 0.75 - fromEdge * 0.25) / 1.7);
        const settle = Math.exp(-Math.max(0, t - 2.6) * 0.7) * (t > 0.9 ? 1 : 0);
        const sway =
          Math.sin(now * 0.9 + i * 0.55 + hang * 2.2) * 0.1 * hang +
          Math.sin(now * 2.6 - hang * 3) * settle * 0.55 * hang * hang * side +
          pointer.x * 0.16 * hang * hang;
        const x = closed + (open - closed) * o + sway;
        const y = height / 2 + 0.25 - j * STEP;
        const depth = z + Math.sin(now * 0.7 + i) * 0.1 * hang;
        const { mesh, at } = slots[k];
        const leaf = kindAt(i, j) === "leaf";
        const last = j === Math.floor(len);
        const hide = (o > 0.5 && j > len ? 1 - (o - 0.5) * 2 : 1) * spare;
        const size = Math.max(0.0001, (last ? 0.33 : leaf ? 0.34 : 0.232 + rnd(k + 7) * 0.045) * hide);
        dummy.position.set(x + (rnd(k + 11) - 0.5) * 0.05, y, depth + (leaf ? -0.08 : (rnd(k + 5) - 0.5) * 0.08));
        // each bloom turns its own way on the thread, most of them towards the viewer
        if (leaf) dummy.rotation.set(0.25, rnd(k + 3) * 6, sway * 0.6);
        else dummy.rotation.set(Math.PI / 2 + (rnd(k) - 0.62) * 1.15, rnd(k + 3) * 6, (rnd(k + 9) - 0.5) * 1.2 + sway * 0.6);
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        meshes[mesh].setMatrixAt(at, dummy.matrix);
        dummy.position.set(x + 0.13, y - 0.13, depth - 0.7);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(size * 1.45);
        dummy.updateMatrix();
        shadow.setMatrixAt(k, dummy.matrix);
      }
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  });

  return <primitive object={garlands.group} />;
}

/** Hanging marigold garlands that part by themselves; `away` starts the ending chosen by `mode`. */
export default function GarlandCurtain({ className, away, mode }: { className?: string; away: boolean; mode: GarlandMode }) {
  return (
    <Stage className={className} camera={{ position: [0, 0, 14], fov: 40 }} studio>
      <hemisphereLight args={["#fff6e6", "#e8b48a", 2.1]} />
      <directionalLight position={[-5, 8, 7]} intensity={3.4} color="#fff0d6" />
      <Curtain away={away} mode={mode} />
    </Stage>
  );
}
