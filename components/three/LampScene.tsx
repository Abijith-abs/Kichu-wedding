"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import Stage from "./Stage";
import { rnd } from "./flowers";
import { BEADS, KINDS, RINGS, WICKS, arrange, flowerGeometry, floorShade, lampGeometries, leafGeometry, loosePetalGeometry, oilGeometry, wickAngle, wickTip } from "./lampModel";

/**
 * One persistent 3D scene: the brass nilavilakku, its five flames and the pookalam.
 * Nothing in it is swapped or cross-faded. A single GSAP timeline (see LampBlessings) moves
 * the values below with the scroll position, so scrolling back runs the same scene in reverse.
 */
export type LampState = {
  /** camera: orbit (deg), height above the horizon (deg), distance, height looked at, field of view */
  orbit: number;
  rise: number;
  dist: number;
  look: number;
  fov: number;
  /** each flame, 0 unlit .. 1 burning */
  fire: number[];
  /** how far the flowers have opened outwards, 0..1 */
  bloom: number;
};

const BACK = new THREE.Color().setRGB(0.0235, 0.0026, 0.0068);
const AMBER = new THREE.Color().setRGB(1, 0.47, 0.13);

/** Values every shader in the scene reads. */
function makeShared() {
  const rings = new Uint8Array(64 * 4);
  for (let i = 0; i < 64; i++) {
    const r = (i / 63) * 6.5;
    const hit = r < 1.18 || r > 4.35 ? null : RINGS.reduce((a, b) => (Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a));
    const c = !hit ? [0.03, 0.004, 0.008] : hit[1] === "leaf" ? [0.03, 0.09, 0.01] : KINDS[hit[1]].mid;
    rings.set([...c.map((v) => Math.sqrt(v) * 255), 255], i * 4);
  }
  const ringMap = new THREE.DataTexture(rings, 64, 1);
  ringMap.minFilter = ringMap.magFilter = THREE.LinearFilter;
  ringMap.needsUpdate = true;
  return {
    uBloom: { value: 0 },
    uFire: { value: 0 }, // all flames together, flickering
    uFloor: { value: floorShade() },
    uRings: { value: ringMap },
    uBack: { value: BACK },
  };
}
type Shared = ReturnType<typeof makeShared>;

const NOISE = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

/* the flames are point lights; the lamp's own metal stands in the way of some of their light */
const POINT = "getPointLightInfo( pointLight, geometryPosition, directLight );";
const lightsWithFlameShade = THREE.ShaderChunk.lights_fragment_begin.replace(POINT, `${POINT}\n directLight.color *= flameShare;`);

/** Aged brass: turned on a lathe, polished by hand, darker where a cloth never reaches. */
function brassMaterial(shared: Shared) {
  const m = new THREE.MeshStandardMaterial({ color: "#fff", metalness: 1, roughness: 0.25 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uRings: shared.uRings, uBloom: shared.uBloom, uFire: shared.uFire });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aShade; varying vec2 vShade; varying vec3 vP;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vShade=aShade; vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        vP=wp.xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vShade; varying vec3 vP; uniform sampler2D uRings; uniform float uBloom,uFire;${NOISE}`)
      .replace("#include <color_fragment>", `
        float patina=n3(vP*3.1)*.6+n3(vP*9.)*.28+n3(vP*31.)*.12;
        float worn=smoothstep(.34,.68,patina);
        float ao=vShade.x;
        vec3 brass=mix(vec3(.60,.335,.095),vec3(.86,.575,.215),worn);
        brass=mix(vec3(.10,.038,.012),brass,smoothstep(.12,.72,ao));
        diffuseColor.rgb=brass;`)
      .replace("#include <roughnessmap_fragment>", `
        float smear=n3(vec3(vP.x*5.,vP.y*46.,vP.z*5.));
        float roughnessFactor=mix(.40,.17,worn)+smear*.09+(1.-smoothstep(.2,.8,ao))*.22;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { // hairline tooling marks round the lathe axis, and hand-beaten unevenness
          vec3 bend=vec3(n3(vP*7.),n3(vP*7.+9.),n3(vP*7.+17.))-.5;
          float line=n3(vec3(0.,vP.y*210.,length(vP.xz)*210.))-.5;
          normal=normalize(normal+bend*.075+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*line*.045);
        }`)
      .replace("#include <lights_fragment_begin>", `float flameShare=vShade.y;\n${lightsWithFlameShade}`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        { vec3 toEye=normalize(geometryViewDir);
          float occ=clamp(pow(clamp(dot(normal,toEye),0.,1.)+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);
          radiance*=occ; iblIrradiance*=ao;
          // the pookalam mirrored in the metal: follow the reflected ray down to the ground
          vec3 rd=inverseTransformDirection(reflect(-toEye,normal),viewMatrix);
          if(rd.y<-.02){ vec2 g=vP.xz-rd.xz*(vP.y/rd.y); float gr=length(g);
            float open=smoothstep(0.,.12,uBloom*1.0-(gr-1.7)/.24*.072);
            vec3 c=texture2D(uRings,vec2(gr/6.5,.5)).rgb; c*=c;
            float fade=smoothstep(6.5,3.6,gr)*smoothstep(-.02,-.5,rd.y)*smoothstep(.7,2.3,gr);
            radiance+=c*open*fade*occ*(.14+.5*uFire); }
        }`);
  };
  return m;
}

/** Petals: coloured root to tip, dark in the creases, a little light shining through. */
function petalMaterial(shared: Shared, kind: { deep: number[]; mid: number[]; tip: number[] }) {
  const own = { uDeep: { value: new THREE.Vector3(...kind.deep) }, uMid: { value: new THREE.Vector3(...kind.mid) }, uTip: { value: new THREE.Vector3(...kind.tip) } };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBloom: shared.uBloom, uFloor: shared.uFloor }, own);
    s.vertexShader = openFlower(s.vertexShader)
      .replace("#include <common>", "#include <common>\nattribute vec2 aPetal; varying vec3 vPet; varying vec3 vP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvPet=vec3(aPetal,aOpen.y); vP=(instanceMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPet; varying vec3 vP; uniform vec3 uDeep,uMid,uTip; uniform sampler2D uFloor;")
      .replace("#include <color_fragment>", `
        vec3 pc=vPet.x<.5?mix(uDeep,uMid,vPet.x*2.):mix(uMid,uTip,vPet.x*2.-1.);
        float gray=dot(pc,vec3(.3,.6,.1));
        pc=mix(vec3(gray),pc,.93+.1*vPet.z)*(.74+.42*vPet.z)*vec3(1.,.94+.12*fract(vPet.z*7.),1.);
        diffuseColor.rgb=pc;
        vec4 around=texture2D(uFloor,vec2(length(vP.xz)/6.5,.5));
        float crease=mix(vPet.y,1.,.18+smoothstep(.0,.26,vP.y)*.3)*mix(.42,1.,smoothstep(.0,.11,vP.y));`)
      .replace("#include <lights_fragment_begin>", `float flameShare=around.g;\n${lightsWithFlameShade}`)
      .replace("#include <opaque_fragment>", "outgoingLight*=crease*mix(.55,1.,around.r);\n outgoingLight+=pc*pc*crease*.05*(1.+3.*around.g);\n#include <opaque_fragment>");
  };
  return m;
}

/** Each flower opens in place when the bloom reaches its ring. */
function openFlower(src: string) {
  return src
    .replace("#include <common>", "#include <common>\nattribute vec2 aOpen; uniform float uBloom;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      float open=clamp((uBloom-aOpen.x)/.15,0.,1.); open=1.-pow(1.-open,3.);
      transformed*=vec3(mix(.45,1.,open),1.,mix(.45,1.,open))*open;
      transformed.y-=(1.-open)*.3*step(.001,open);`);
}

function useDispose(items: { dispose: () => void }[]) {
  useEffect(() => () => items.forEach((i) => i.dispose()), [items]);
}

/* ───────── parts ───────── */

function Lamp({ shared, state, lite }: { shared: Shared; state: RefObject<LampState>; lite: boolean }) {
  const geos = useMemo(() => lampGeometries(lite), [lite]);
  const brass = useMemo(() => brassMaterial(shared), [shared]);
  const oilGeo = useMemo(() => oilGeometry(), []);
  const oil = useMemo(() => new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(0.016, 0.0055, 0.001), roughness: 0.06, metalness: 0, ior: 1.47, specularIntensity: 1, envMapIntensity: 1.3 }), []);
  const cotton = useMemo(() => new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.62, 0.48, 0.3), roughness: 0.95 }), []);
  const char = useMemo(() => new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.025, 0.014, 0.01), roughness: 1, emissive: new THREE.Color().setRGB(1, 0.16, 0.02), emissiveIntensity: 0 }), []);
  const wicks = useMemo(
    () =>
      Array.from({ length: WICKS }, (_, i) => {
        const a = wickAngle(i);
        const at = (r: number, y: number) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        const curve = new THREE.CatmullRomCurve3([at(0.62, 2.695), at(0.88, 2.725), at(1.03, 2.768), at(1.115, 2.815), at(1.135, 2.87)]);
        const tip = new THREE.CatmullRomCurve3([at(1.118, 2.822), at(1.13, 2.848), at(1.136, 2.888)]);
        return [new THREE.TubeGeometry(curve, 28, 0.018, 10), new THREE.TubeGeometry(tip, 6, 0.0165, 10)];
      }),
    []
  );
  const beads = useRef<THREE.InstancedMesh>(null);
  const beadGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 10, 8);
    g.setAttribute("aShade", new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill([0.72, 0.12]).flat(), 2));
    return g;
  }, []);
  const total = BEADS.reduce((s, b) => s + b[0], 0);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    let k = 0;
    for (const [n, r, y, size] of BEADS)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        o.scale.setScalar(size);
        o.updateMatrix();
        beads.current?.setMatrixAt(k++, o.matrix);
      }
    if (beads.current) beads.current.instanceMatrix.needsUpdate = true;
  }, []);
  const all = useMemo(() => [...geos, brass, oilGeo, oil, cotton, char, beadGeo, ...wicks.flat()], [geos, brass, oilGeo, oil, cotton, char, beadGeo, wicks]);
  useDispose(all);
  const glow = useRef(char);
  useFrame(() => {
    glow.current.emissiveIntensity = (state.current.fire.reduce((a, b) => a + b, 0) / WICKS) * 5;
  });
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={brass} castShadow receiveShadow />
      ))}
      <instancedMesh ref={beads} args={[beadGeo, brass, total]} frustumCulled={false} castShadow={!lite} />
      <mesh geometry={oilGeo} material={oil} />
      {wicks.map(([wick, tip], i) => (
        <group key={i}>
          <mesh geometry={wick} material={cotton} castShadow />
          <mesh geometry={tip} material={char} />
        </group>
      ))}
    </group>
  );
}

function Pookalam({ shared, lite }: { shared: Shared; lite: boolean }) {
  const group = useMemo(() => {
    const g = new THREE.Group();
    const shadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    shadow.onBeforeCompile = (s) => {
      s.uniforms.uBloom = shared.uBloom;
      s.vertexShader = openFlower(s.vertexShader);
    };
    const flowers = arrange();
    const add = (kind: string, variant: number, geo: THREE.BufferGeometry, colours: { deep: number[]; mid: number[]; tip: number[] }, cast = true) => {
      const mine = flowers.filter((f) => f.kind === kind && f.variant === variant);
      if (!mine.length) return;
      geo.setAttribute("aOpen", new THREE.InstancedBufferAttribute(new Float32Array(mine.flatMap((f) => [f.delay, f.seed])), 2));
      const mesh = new THREE.InstancedMesh(geo, petalMaterial(shared, colours), mine.length);
      mine.forEach((f, i) => mesh.setMatrixAt(i, f.matrix));
      mesh.frustumCulled = false;
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = shadow;
      g.add(mesh);
    };
    for (const kind of Object.keys(KINDS)) for (let v = 0; v < 3; v++) add(kind, v, flowerGeometry(kind, v + 1, lite), KINDS[kind]);
    const green = { deep: [0.006, 0.024, 0.003], mid: [0.03, 0.1, 0.011], tip: [0.1, 0.22, 0.035] };
    for (let v = 0; v < 3; v++) add("leaf", v, leafGeometry(), green);
    add("looseOrange", 0, loosePetalGeometry(), KINDS.orange, false);
    add("looseYellow", 0, loosePetalGeometry(), KINDS.yellow, false);
    add("looseRed", 0, loosePetalGeometry(), KINDS.red, false);
    return g;
  }, [shared, lite]);
  useEffect(
    () => () =>
      group.children.forEach((c) => {
        const m = c as THREE.InstancedMesh;
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
        m.dispose();
      }),
    [group]
  );
  return <primitive object={group} />;
}

/** Polished dark stone that melts into the backdrop, so there is no horizon line. */
function Ground({ shared }: { shared: Shared }) {
  const mat = useMemo(() => {
    const m = new THREE.MeshLambertMaterial({ color: "#fff" });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uFloor: shared.uFloor, uBack: shared.uBack });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <project_vertex>", "#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vP; uniform sampler2D uFloor; uniform vec3 uBack;${NOISE}`)
        .replace("#include <color_fragment>", `
          float stone=n3(vP*1.3)*.6+n3(vP*4.)*.3+n3(vP*15.)*.1;
          diffuseColor.rgb=mix(vec3(.026,.0042,.008),vec3(.062,.0105,.018),stone);
          float gr=length(vP.xz); vec4 around=texture2D(uFloor,vec2(gr/6.5,.5));`)
        .replace("#include <lights_fragment_begin>", `float flameShare=around.g;\n${lightsWithFlameShade}`)
        .replace("#include <opaque_fragment>", `outgoingLight*=around.r;
          outgoingLight=mix(outgoingLight,uBack,smoothstep(3.8,9.5,gr));
          outgoingLight+=(h3(vec3(gl_FragCoord.xy,1.))-.5)*.0012; // hides colour banding in the dark
          #include <opaque_fragment>`);
    };
    return m;
  }, [shared]);
  const geo = useMemo(() => new THREE.CircleGeometry(40, 48), []);
  useDispose(useMemo(() => [mat, geo], [mat, geo]));
  return <mesh geometry={geo} material={mat} rotation-x={-Math.PI / 2} receiveShadow />;
}

/** Deep wine backdrop, a touch lighter behind the lamp. Meets the ground in exactly the same colour. */
function Backdrop({ shared }: { shared: Shared }) {
  const geo = useMemo(() => new THREE.SphereGeometry(60, 32, 24), []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uBack: shared.uBack, uFire: shared.uFire },
        vertexShader: `varying vec3 vD; varying vec4 vC; void main(){ vD=position; vC=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=vC; }`,
        fragmentShader: `varying vec3 vD; varying vec4 vC; uniform vec3 uBack; uniform float uFire;
          float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
          void main(){ float up=smoothstep(0.,.35,normalize(vD).y); vec2 q=vC.xy/vC.w-vec2(.38,.25); q.x*=1.3;
            float halo=exp(-dot(q,q)*1.7)*up;
            vec3 c=uBack*(1.-.25*up)+vec3(.050,.0068,.0120)*halo*(.55+.6*uFire);
            gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)*.0012,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [shared]
  );
  useDispose(useMemo(() => [geo, mat], [geo, mat]));
  return <mesh geometry={geo} material={mat} renderOrder={-1} />;
}

/* ───────── fire ───────── */

const flameVert = `uniform float uHigh; varying vec2 v;
void main(){ v=position.xy; vec4 c=modelMatrix*vec4(0.,0.,0.,1.);
  // turn towards the camera but stay upright, as a real flame does
  vec3 up=vec3(0.,1.,0.), right=normalize(cross(up,cameraPosition-c.xyz));
  vec3 w=c.xyz+right*position.x*uHigh*1.1+up*(position.y+.42)*uHigh;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
/* v.x runs -1..1 across, v.y -1..1 upwards; the wick is at v.y=-.42 */
const flameFrag = `precision highp float; varying vec2 v; uniform float uT,uOn,uSeed,uPower;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  float t=mod(uT,600.)+uSeed*17.;
  vec2 p=vec2(v.x*1.1,v.y+.42);
  float H=.86*(.86+.16*uPower)*mix(.25,1.,uOn)*smoothstep(0.,.12,uOn);
  float y=p.y/max(H,.001),k=clamp(y,0.,1.);
  float sway=(n(vec2(t*.9,uSeed*3.))-.5)*.15+(n(vec2(t*2.9-k*1.6,uSeed*7.))-.5)*.08;
  float x=p.x-sway*k*k; x+=(n(vec2(p.x*8.,p.y*6.-t*3.4))-.5)*.022*k;
  float w=.150*pow(k+.015,.42)*pow(1.-k,.72)*1.55*(.6+.4*uOn);
  float d=abs(x)/max(w,.0008), inside=step(0.,y)*step(y,1.);
  float body=smoothstep(1.,.5,d)*inside;
  float core=smoothstep(.85,.05,d)*smoothstep(.03,.24,k)*smoothstep(1.,.45,k)*inside;
  vec3 c=mix(vec3(1.,.47,.075),vec3(1.,.17,.014),smoothstep(.5,1.,k)*.8+.5*smoothstep(.45,1.,d));
  c=mix(c,vec3(1.,.83,.42),core);
  float a=body*mix(.28,1.,smoothstep(.02,.30,k));
  a*=1.-.45*smoothstep(.17,.02,k)*smoothstep(.6,.0,d); // darker cone just above the wick
  vec3 col=c*a*(1.5+2.6*core);
  col+=vec3(.05,.15,.75)*smoothstep(1.35,.5,d)*smoothstep(.22,.02,k)*step(0.,y)*.55*uOn;
  // light scattered in the warm air around the flame
  vec2 q=vec2(p.x-sway*.3,(p.y-.40*H)*.62); float r2=dot(q,q);
  float g=uOn*(.55+.5*uPower);
  col+=(vec3(1.,.40,.09)*exp(-r2*42.)*.34+vec3(1.,.27,.05)*exp(-r2*12.)*.10+vec3(1.,.18,.035)*exp(-r2*4.4)*.035)*g;
  col*=smoothstep(1.,.6,abs(v.x))*smoothstep(1.,.68,abs(v.y));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const flicker = (t: number, i: number) => {
  const n = (x: number, k: number) => {
    const f = x - Math.floor(x);
    const e = f * f * (3 - 2 * f);
    return rnd(Math.floor(x) + k * 57) * (1 - e) + rnd(Math.floor(x) + 1 + k * 57) * e;
  };
  return 0.8 + 0.26 * n(t * 1.7 + i * 11, i) + 0.12 * n(t * 6.1 + i * 5, i + 9);
};

function Fire({ shared, state }: { shared: Shared; state: RefObject<LampState> }) {
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const geo = useMemo(() => new THREE.PlaneGeometry(2, 2), []);
  const mats = useMemo(
    () =>
      Array.from({ length: WICKS }, (_, i) =>
        new THREE.ShaderMaterial({
          vertexShader: flameVert,
          fragmentShader: flameFrag,
          uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uSeed: { value: i + 1 }, uPower: { value: 1 }, uHigh: { value: 0.45 } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      ),
    []
  );
  useDispose(useMemo(() => [geo, ...mats], [geo, mats]));
  const live = useRef({ shared, mats });
  useFrame(({ clock }) => {
    const { shared: s, mats: m } = live.current;
    const t = clock.elapsedTime;
    let sum = 0;
    m.forEach((mat, i) => {
      const on = state.current.fire[i];
      const power = flicker(t, i);
      mat.uniforms.uT.value = t;
      mat.uniforms.uOn.value = on;
      mat.uniforms.uPower.value = power;
      const l = lights.current[i];
      if (l) {
        l.intensity = on * power * 4;
        // the light leans with the flame, so highlights on the brass drift very slightly
        l.position.y = 3.06 + (power - 1) * 0.12;
      }
      sum += on * power;
    });
    s.uFire.value = sum / WICKS;
  });
  return (
    <>
      {mats.map((m, i) => {
        const p = wickTip(i);
        return (
          <group key={i}>
            <mesh position={p} geometry={geo} material={m} frustumCulled={false} renderOrder={5} />
            <pointLight ref={(l) => void (lights.current[i] = l)} position={[p.x, 3.06, p.z]} color={AMBER} intensity={0} decay={2} />
          </group>
        );
      })}
    </>
  );
}

/* ───────── air, light, camera ───────── */

/** Dust drifting through the lamplight in front of and behind the lamp: gives the camera move depth. */
function Air({ state, lite }: { state: RefObject<LampState>; lite: boolean }) {
  const { geo, mat } = useMemo(() => {
    const near = lite ? 26 : 46;
    const far = 0;
    const pos: number[] = [];
    const info: number[] = [];
    for (let i = 0; i < near + far; i++) {
      const back = i >= near;
      const a = rnd(i * 3 + 1) * Math.PI * 2;
      const r = back ? 13 + rnd(i * 5) * 8 : 1.6 + rnd(i * 5) * 4;
      pos.push(Math.cos(a) * r, back ? 1.2 + rnd(i * 7) * 6.5 : rnd(i * 7) * 5, Math.sin(a) * r);
      info.push(back ? 0.5 + rnd(i * 11) * 0.6 : 0.012 + rnd(i * 11) * 0.02, rnd(i * 13), back ? 1 : 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uPx: { value: 800 } },
      vertexShader: `attribute vec3 aInfo; uniform float uT,uPx; varying vec2 vI;
        void main(){ vec3 p=position; if(aInfo.z<.5){ p.y=mod(p.y+uT*(.05+aInfo.y*.06),5.); p.x+=sin(uT*.3+aInfo.y*20.)*.25; }
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=min(180.,uPx*aInfo.x/-mv.z);
          vI=vec2(aInfo.z,aInfo.z>.5?1.:smoothstep(0.,.8,p.y)*smoothstep(5.,3.5,p.y)*(.5+.5*sin(uT*1.3+aInfo.y*40.))); }`,
      fragmentShader: `uniform float uOn; varying vec2 vI;
        void main(){ float r=length(gl_PointCoord-.5)*2.; float disc=vI.x>.5?smoothstep(1.,.82,r)*(.6+.4*r):exp(-r*r*4.)*smoothstep(1.,.7,r);
          vec3 c=vI.x>.5?vec3(.115,.022,.012)*.55:vec3(1.,.5,.16)*.5;
          gl_FragColor=vec4(c*disc*vI.y*mix(vI.x>.5?.55:.0,1.,uOn),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, [lite]);
  useDispose(useMemo(() => [geo, mat], [geo, mat]));
  const live = useRef(mat);
  useLayoutEffect(() => {
    live.current = mat;
  }, [mat]);
  useFrame(({ clock, size, viewport, camera }) => {
    const u = live.current.uniforms;
    u.uT.value = clock.elapsedTime;
    u.uOn.value = state.current.fire.reduce((a, b) => a + b, 0) / WICKS;
    u.uPx.value = (size.height * viewport.dpr) / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

/** A small photo studio, seen only as reflections in the brass. */
function Studio() {
  const gl = useThree((s) => s.gl);
  const env = useMemo(() => {
    const room = new THREE.Scene();
    const add = (w: number, h: number, x: number, y: number, z: number, c: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...c), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    room.background = new THREE.Color().setRGB(0.03, 0.007, 0.011);
    add(5, 5, -7, 5.5, 5, [9, 6.6, 4]); // warm key softbox
    add(1.1, 9, 7, 2.5, 5.5, [7, 5.4, 3.7]); // tall strip down the stem
    add(2.2, 9, 6, 3, -7, [4.6, 1.3, 1.1]); // rose rim from behind
    add(1.4, 8, -8, 2.5, -5, [2.6, 1.1, 0.6]);
    add(7, 2.4, 0, 9, -1, [2.4, 1.7, 1.1]); // overhead bounce
    const p = new THREE.PMREMGenerator(gl);
    const target = p.fromScene(room, 0.025);
    p.dispose();
    room.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    return target;
  }, [gl]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive attach="environment" object={env.texture} />;
}

function Director({ shared, state, lite }: { shared: Shared; state: RefObject<LampState>; lite: boolean }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const eye = useRef(new THREE.Vector3());
  const seen = useRef({ bloom: -1, last: -1, still: 0, slow: 0, x: 0, y: 0 });
  const live = useRef(shared);
  const setDpr = useThree((s) => s.setDpr);
  useFrame(({ camera, size, gl, pointer, viewport }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const wide = size.width >= 900 && size.width > size.height;
    const tall = size.height / size.width;
    const s = seen.current;
    s.x += (pointer.x - s.x) * Math.min(1, dt * 2.5);
    s.y += (pointer.y - s.y) * Math.min(1, dt * 2.5);
    // on narrow screens stand further back, so the full pookalam still fits
    const reach = wide ? 1 : THREE.MathUtils.clamp(0.62 + tall * 0.42, 1, 1.62);
    const d = state.current.dist * reach;
    const orbit = THREE.MathUtils.degToRad(state.current.orbit + s.x * 2.2);
    const rise = THREE.MathUtils.degToRad(state.current.rise - s.y * 1.1);
    eye.current.set(Math.sin(orbit) * Math.cos(rise) * d, state.current.look + Math.sin(rise) * d, Math.cos(orbit) * Math.cos(rise) * d);
    cam.position.copy(eye.current);
    cam.lookAt(0, state.current.look, 0);
    cam.fov = state.current.fov;
    // text sits on the left (wide) or above (narrow): slide the picture, keeping true perspective
    cam.setViewOffset(size.width, size.height, wide ? -size.width * 0.185 : 0, wide ? 0 : -size.height * 0.15, size.width, size.height);
    cam.updateProjectionMatrix();

    live.current.uBloom.value = state.current.bloom;
    const lit = live.current.uFire.value;
    if (key.current) key.current.intensity = 2.5 + Math.min(1, lit) * 1.5;
    // the key light never moves, so its shadows only need drawing in small steps while flowers open
    const gap = Math.abs(state.current.bloom - s.bloom);
    s.still = gap > 0 && state.current.bloom === s.last ? s.still + 1 : 0;
    s.last = state.current.bloom;
    if (gap > 0.01 || s.still > 4) {
      s.bloom = state.current.bloom;
      gl.shadowMap.needsUpdate = true;
    }
    // hold a smooth frame rate on slower devices by drawing fewer pixels
    if (dt > 0.024 && dt < 0.2) s.slow++;
    else s.slow = Math.max(0, s.slow - 0.5);
    if (s.slow > 16 && viewport.dpr > 0.8) {
      s.slow = 0;
      setDpr(Math.max(0.8, viewport.dpr * 0.84));
    }
  });
  return (
    <directionalLight
      ref={key}
      position={[-5.5, 7.2, 4.4]}
      color="#ffdcae"
      castShadow
      shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]}
      shadow-camera-left={-5.4}
      shadow-camera-right={5.4}
      shadow-camera-top={5.4}
      shadow-camera-bottom={-5.4}
      shadow-camera-near={1}
      shadow-camera-far={18}
      shadow-radius={3.2}
      shadow-bias={-0.0006}
      shadow-normalBias={0.018}
    />
  );
}

export default function LampScene({ state, className }: { state: RefObject<LampState>; className?: string }) {
  const shared = useMemo(() => makeShared(), []);
  // phones and tablets get lighter models and shadows; the look stays the same
  const lite = useMemo(() => typeof window !== "undefined" && (window.innerWidth < 900 || window.matchMedia("(pointer: coarse)").matches), []);
  return (
    <Stage early className={className} camera={{ position: [0, 3, 8], fov: 34 }} studio maxDpr={lite ? 1.6 : 1.5}>
      <Backdrop shared={shared} />
      <Studio />
      <hemisphereLight args={["#ffe2cf", "#5a1626", 0.62]} />
      <directionalLight position={[4.6, 4.2, -5.5]} intensity={0.75} color="#ff8f78" />
      <Lamp shared={shared} state={state} lite={lite} />
      <Pookalam shared={shared} lite={lite} />
      <Ground shared={shared} />
      <Fire shared={shared} state={state} />
      <Air state={state} lite={lite} />
      <Director shared={shared} state={state} lite={lite} />
    </Stage>
  );
}
