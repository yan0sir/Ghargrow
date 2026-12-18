import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildAxion, buildCombine, buildTractorCart, sprayMaterial } from "@/components/farm/models";
import { models } from "./glb";

/*
 * The live farm behind the home hero. The land is built in Blender (scripts/hero-land.py): a terrain heightmap
 * with an escarpment on the horizon, the pivot circles and the farm road (hero-layout.json), date palms,
 * windbreak trees, scrub, the farm compound (sheds, grain silos, a water tower) and a low-poly centre-pivot kit
 * (hero-land.glb). Here it comes alive: wind runs through the grass and the crops, clouds drift and their shadows
 * slide over the fields, flocks of birds wheel overhead, the pivots walk round their circles spraying, a combine
 * harvests the wheat with its grain cart alongside, and a tractor and trailer drive the farm road.
 * Units are metres; three.js axes (x right, y up, z toward the camera).
 */

/** horizon haze and zenith */
const SKY = 0xcfe1ef;
const ZENITH = 0x4f93d6;

export type FarmAnchor = { id: string; pos: THREE.Vector3; label?: [number, number] };

type Layout = {
  fields: [number, number, number, number][];
  road: [number, number][];
  compound: [number, number];
  height: { n: number; x0: number; z0: number; size: number; offset: number; scale: number };
  place: Record<"euc" | "palm" | "scrub", [number, number, number, number, number][]>;
};

/** colours for the Blender materials (the vertex colours only vary them) */
const LOOK: Record<string, { c: number; m?: number; r?: number }> = {
  H_bark: { c: 0x6b5a47, r: 0.95 },
  H_leaf: { c: 0x56673a, r: 0.9 },
  H_palmtrunk: { c: 0x8a7458, r: 0.95 },
  H_frond: { c: 0x667f3c, r: 0.85 },
  H_scrub: { c: 0x7f7b4f, r: 1 },
  H_wall: { c: 0xdcd6ca, r: 0.85 },
  H_roof: { c: 0xa3abb0, m: 0.55, r: 0.45 },
  H_silo: { c: 0xc8cdd0, m: 0.65, r: 0.35 },
  H_concrete: { c: 0xa39d92, r: 0.95 },
  H_galv: { c: 0xbfc6cb, m: 0.7, r: 0.4 },
  H_tyre: { c: 0x262624, r: 0.9 },
  H_motor: { c: 0xc9c4b4, r: 0.6 },
};

const SPAN = 46.4;
const DROPS = Array.from({ length: 15 }, (_, i) => 2.1 + i * 2.96);
/** wind: one direction for the grass, the crops and the trees */
const WIND = new THREE.Vector2(0.9, 0.42).normalize();

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const easeIO = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/* ───────── shared shader bits ───────── */
const NOISE = /* glsl */ `
  float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), u.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), u.x), u.y); }
`;
const time = { value: 0 };
const drift = { value: new THREE.Vector2() };

/** sways a material's vertices with the wind: `amount` metres per metre above `from` (local height) */
function sway(mat: THREE.Material, amount: number, from: number) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 sroot = instanceMatrix[3].xyz;
        #else
          vec3 sroot = vec3(0.0);
        #endif
        float sh = max(position.y - ${from.toFixed(1)}, 0.0);
        float sg = 0.55 + 0.45 * sin(uTime * 1.1 + sroot.x * 0.07 + sroot.z * 0.05);
        float sf = sin(uTime * 2.3 + sroot.z * 0.3 + position.y * 0.4) * 0.25;
        transformed.xz += vec2(${WIND.x.toFixed(3)}, ${(-WIND.y).toFixed(3)}) * sh * ${amount.toFixed(4)} * (sg + sf);`,
      );
  };
  mat.customProgramCacheKey = () => `sway${amount}${from}`;
}

/* ───────── ground ───────── */
function groundGeometry(cx: number, cz: number, h: (x: number, z: number) => number) {
  const RINGS = 180,
    SEGS = 200;
  const pos: number[] = [],
    idx: number[] = [];
  pos.push(cx, h(cx, cz), cz);
  for (let i = 1; i <= RINGS; i++) {
    const r = 0.8 * (Math.pow(1.047, i) - 1);
    for (let j = 0; j < SEGS; j++) {
      const a = (j / SEGS) * Math.PI * 2;
      const x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      pos.push(x, h(x, z), z);
    }
  }
  const at = (i: number, j: number) => (i === 0 ? 0 : 1 + (i - 1) * SEGS + (j % SEGS));
  for (let j = 0; j < SEGS; j++) idx.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i < RINGS; i++)
    for (let j = 0; j < SEGS; j++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function groundMaterial(L: Layout, cut: { value: number }) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.25 });
  const fields = L.fields.map(([x, z, r, t]) => new THREE.Vector4(x, z, r, t));
  const road = L.road.slice(0, -1).map((p, i) => new THREE.Vector4(p[0], p[1], L.road[i + 1][0], L.road[i + 1][1]));
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uF: { value: fields },
      uRoad: { value: road },
      uTime: time,
      uDrift: drift,
      uCut: cut,
    });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWp;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWp;
        uniform vec4 uF[${fields.length}];
        uniform vec4 uRoad[${road.length}];
        uniform float uTime; uniform vec2 uDrift; uniform float uCut;
        ${NOISE}
        float segd(vec2 p, vec4 s){ vec2 a = s.xy, b = s.zw, pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
        vec2 p = vWp.xz;
        float nA = vnoise(p * 0.004) * 0.6 + vnoise(p * 0.021) * 0.3 + vnoise(p * 0.13) * 0.1;
        // sand and gravel between the circles
        vec3 col = mix(vec3(0.80, 0.68, 0.50), vec3(0.69, 0.55, 0.39), nA);
        col = mix(col, vec3(0.60, 0.51, 0.39), smoothstep(0.62, 0.9, vnoise(p * 0.05)) * 0.4);
        // the grassy paddock round the yard where the camera lands
        float pd = length(p - vec2(-5.0, 18.0)) + (vnoise(p * 0.05) - 0.5) * 34.0;
        vec3 grass = mix(vec3(0.30, 0.42, 0.15), vec3(0.42, 0.50, 0.22), vnoise(p * 0.07));
        col = mix(col, grass, 1.0 - smoothstep(58.0, 86.0, pd));
        // the pivot circles
        for (int i = 0; i < ${fields.length}; i++) {
          vec4 f = uF[i];
          float d = length(p - f.xy);
          float inF = 1.0 - smoothstep(f.z - 1.2, f.z + 1.2, d);
          if (inF <= 0.0) continue;
          float v = vnoise(p * 0.03 + f.xy);
          bool cutRing = (i == 1 && d > uCut);
          vec3 c;
          if (f.w < 0.5) c = mix(vec3(0.24, 0.40, 0.12), vec3(0.34, 0.49, 0.17), v);
          else if (f.w < 1.5) c = mix(vec3(0.80, 0.64, 0.30), vec3(0.88, 0.74, 0.42), v);
          else if (f.w < 2.5) c = mix(vec3(0.38, 0.52, 0.18), vec3(0.62, 0.50, 0.34), 0.3 + 0.3 * sin(d * 7.85));
          else c = mix(vec3(0.72, 0.60, 0.42), vec3(0.62, 0.50, 0.34), 0.5 + 0.5 * sin(d * 6.0));
          if (cutRing) c = mix(vec3(0.84, 0.74, 0.52), vec3(0.74, 0.63, 0.43), 0.5 + 0.5 * sin(d * 9.0));
          c *= 0.94 + 0.06 * (0.5 + 0.5 * sin(d * 12.566));
          // gusts rolling over the standing crop
          if (f.w < 1.5 && !cutRing) {
            float wave = sin(dot(p, vec2(${(WIND.x * 0.12).toFixed(4)}, ${(-WIND.y * 0.12).toFixed(4)})) - uTime * 1.7 + vnoise(p * 0.015) * 6.0);
            c *= 1.0 + 0.075 * wave;
          }
          // the towers' wheel tracks, one ring per span, and the bare pad at the centre
          float m = mod(d, ${SPAN.toFixed(1)});
          c = mix(c, vec3(0.62, 0.50, 0.37), (1.0 - smoothstep(0.5, 1.3, min(m, ${SPAN.toFixed(1)} - m))) * step(20.0, d) * 0.85);
          c = mix(vec3(0.66, 0.57, 0.44), c, smoothstep(6.0, 9.0, d));
          col = mix(col, c, inF);
        }
        // the farm road, with tyre ruts
        float rd = 1e5;
        for (int i = 0; i < ${road.length}; i++) rd = min(rd, segd(p, uRoad[i]));
        vec3 dirt = mix(vec3(0.76, 0.65, 0.49), vec3(0.67, 0.56, 0.41), vnoise(p * 0.3));
        dirt *= 1.0 - 0.14 * (1.0 - smoothstep(0.15, 0.45, abs(rd - 1.1)));
        col = mix(col, dirt, 1.0 - smoothstep(3.0, 4.4, rd));
        // cloud shadows sliding over the land
        vec2 q = (p - uDrift) * 0.0021;
        float cs = smoothstep(0.55, 0.74, vnoise(q) * 0.7 + vnoise(q * 2.7) * 0.3);
        col *= 1.0 - 0.3 * cs;
        // picked as sRGB; lighting works in linear
        diffuseColor.rgb = pow(col, vec3(2.2));
        }`,
      );
  };
  return mat;
}

/* ───────── grass and alfalfa, bending in the wind ───────── */
function buildBlades(L: Layout, h: (x: number, z: number) => number, n: number) {
  const blade = new THREE.BufferGeometry();
  const Lp = [-0.02, 0, 0],
    Rp = [0.02, 0, 0],
    Tp = [0.002, 1, 0.012];
  blade.setAttribute("position", new THREE.Float32BufferAttribute([...Lp, ...Rp, ...Tp, ...Rp, ...Lp, ...Tp], 3));
  blade.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  const root = [0.8, 0.8, 0.8],
    tip = [1.2, 1.2, 1.1];
  blade.setAttribute("color", new THREE.Float32BufferAttribute([...root, ...root, ...tip, ...root, ...root, ...tip], 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace(
      "#include <project_vertex>",
      `vec4 wp = instanceMatrix * vec4(transformed, 1.0);
      vec3 rt = instanceMatrix[3].xyz;
      float bh = length(instanceMatrix[1].xyz);
      float hy = position.y;
      float gust = 0.5 + 0.5 * sin(dot(rt.xz, vec2(${(WIND.x * 0.09).toFixed(4)}, ${(-WIND.y * 0.09).toFixed(4)})) - uTime * 1.7);
      gust *= gust;
      float flutter = sin(uTime * 3.4 + rt.x * 1.7 + rt.z * 1.3);
      float bend = (0.22 + 0.95 * gust + 0.12 * flutter) * hy * hy * bh;
      wp.xz += vec2(${WIND.x.toFixed(3)}, ${(-WIND.y).toFixed(3)}) * bend * 0.85;
      wp.y -= bend * 0.3;
      vec4 mvPosition = modelViewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  const mesh = new THREE.InstancedMesh(blade, mat, n);
  const [fx, fz, fr] = L.fields[0];
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    p = new THREE.Vector3(),
    col = new THREE.Color(),
    e = new THREE.Euler();
  let k = 0;
  for (let tries = 0; tries < n * 4 && k < n; tries++) {
    const r = 0.6 + 150 * Math.pow(Math.random(), 1.7);
    const a = Math.random() * Math.PI * 2;
    const x = -2 + Math.cos(a) * r,
      z = 20 + Math.sin(a) * r;
    const crop = Math.hypot(x - fx, z - fz) < fr - 1;
    const paddock = Math.hypot(x + 5, z - 18) < 64 + (Math.random() - 0.5) * 22;
    if (!crop && !paddock) continue;
    p.set(x, h(x, z), z);
    e.set((Math.random() - 0.5) * 0.35, Math.random() * Math.PI, (Math.random() - 0.5) * 0.35);
    q.setFromEuler(e);
    const far = Math.max(0, r - 25) / 60;
    if (crop) {
      s.set(1.6 + far, 0.35 + Math.random() * 0.25, 1.6 + far);
      col.setHSL(0.24 + Math.random() * 0.04, 0.5 + Math.random() * 0.15, 0.26 + Math.random() * 0.08);
    } else {
      s.set(1 + far, 0.1 + Math.random() * 0.2, 1 + far);
      col.setHSL(0.2 + Math.random() * 0.05, 0.38 + Math.random() * 0.15, 0.3 + Math.random() * 0.1);
    }
    m.compose(p, q, s);
    mesh.setMatrixAt(k, m);
    mesh.setColorAt(k, col);
    k++;
  }
  mesh.count = k;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/* ───────── birds ───────── */
function buildBirds() {
  // nose toward -z, wings along ±x; aW = 0 on the body, 1 at the wing tips
  const P = [
    [0, 0, -0.2], [-0.04, 0, 0], [0, 0, 0.2],
    [0, 0, -0.2], [0, 0, 0.2], [0.04, 0, 0],
    [-0.06, 0, -0.07], [-0.55, 0.02, 0.06], [-0.06, 0, 0.09],
    [0.06, 0, -0.07], [0.06, 0, 0.09], [0.55, 0.02, 0.06],
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P.flat(), 3));
  geo.setAttribute("aW", new THREE.Float32BufferAttribute(P.map((v) => Math.min(1, Math.abs(v[0]) / 0.55)), 1));
  const flocks = [
    { n: 34, c: new THREE.Vector3(-60, 34, -110), r: [150, 85], w: 0.055, y: 7, spread: [11, 3.5, 13] },
    { n: 18, c: new THREE.Vector3(170, 52, -260), r: [230, 140], w: -0.034, y: 10, spread: [16, 5, 18] },
    { n: 26, c: new THREE.Vector3(-150, 16, -40), r: [90, 55], w: 0.085, y: 4, spread: [8, 2.5, 9] },
    { n: 9, c: new THREE.Vector3(60, 70, -380), r: [140, 120], w: 0.04, y: 12, spread: [6, 3, 22] },
  ];
  const N = flocks.reduce((a, f) => a + f.n, 0);
  const phase = new Float32Array(N),
    speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    phase[i] = Math.random() * 6.28;
    speed[i] = 9 + Math.random() * 4;
  }
  geo.setAttribute("aPh", new THREE.InstancedBufferAttribute(phase, 1));
  geo.setAttribute("aSp", new THREE.InstancedBufferAttribute(speed, 1));
  const mat = new THREE.MeshBasicMaterial({ color: 0x2c2f31, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime; attribute float aW; attribute float aPh; attribute float aSp;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float glide = 0.25 + 0.75 * smoothstep(-0.3, 0.3, sin(uTime * 0.37 + aPh));
        float fl = sin(uTime * aSp + aPh);
        transformed.y += aW * fl * 0.3 * glide;
        transformed.x *= 1.0 - 0.18 * aW * max(fl, 0.0) * glide;`,
      );
  };
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.frustumCulled = false;
  const members = flocks.map((f) =>
    Array.from({ length: f.n }, () => ({
      o: new THREE.Vector3((Math.random() - 0.5) * 2 * f.spread[0], (Math.random() - 0.5) * 2 * f.spread[1], (Math.random() - 0.5) * 2 * f.spread[2]),
      p: Math.random() * 6.28,
      s: 0.85 + Math.random() * 0.35,
    })),
  );
  const m = new THREE.Matrix4(),
    pos = new THREE.Vector3(),
    ahead = new THREE.Vector3(),
    up = new THREE.Vector3(),
    off = new THREE.Vector3(),
    sc = new THREE.Vector3();
  const at = (f: (typeof flocks)[number], t: number, out: THREE.Vector3) =>
    out.set(f.c.x + f.r[0] * Math.cos(f.w * t), f.c.y + f.y * Math.sin(f.w * t * 2.3), f.c.z + f.r[1] * Math.sin(f.w * t));
  const update = (t: number) => {
    let i = 0;
    flocks.forEach((f, fi) => {
      for (const b of members[fi]) {
        const tt = t + b.p * 0.02;
        at(f, tt, pos);
        at(f, tt + 0.4, ahead);
        const dir = ahead.clone().sub(pos).normalize();
        const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
        off.copy(b.o);
        off.x += Math.sin(t * 0.6 + b.p) * 1.6;
        off.y += Math.sin(t * 0.9 + b.p * 2) * 0.8;
        off.z += Math.cos(t * 0.5 + b.p) * 1.6;
        pos.addScaledVector(side, off.x).addScaledVector(dir, off.z);
        pos.y += off.y;
        ahead.copy(pos).add(dir);
        // bank into the turn
        up.set(0, 1, 0).addScaledVector(side, -Math.sign(f.w) * 0.35).normalize();
        m.lookAt(pos, ahead, up);
        sc.setScalar(b.s * 1.6);
        m.scale(sc);
        m.setPosition(pos);
        mesh.setMatrixAt(i++, m);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, update };
}

/* ───────── clouds ───────── */
function buildClouds() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 9; i++) {
    const x = 64 + (Math.random() - 0.5) * 40,
      y = 64 + (Math.random() - 0.5) * 30,
      r = 26 + Math.random() * 24;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.55)");
    gr.addColorStop(0.6, "rgba(255,255,255,0.25)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const tones = [0xc9d3de, 0xe4eaf0, 0xffffff].map((col) => new THREE.SpriteMaterial({ map: tex, color: col, fog: false, depthWrite: false, transparent: true, opacity: 0.95 }));
  const group = new THREE.Group();
  const clouds: THREE.Group[] = [];
  for (let k = 0; k < 22; k++) {
    const cloud = new THREE.Group();
    const w = 0.7 + Math.random() * 0.8;
    for (let i = 0; i < 16; i++) {
      const y = Math.pow(Math.random(), 1.6) * 42 * w;
      const s = new THREE.Sprite(tones[y < 10 * w ? 0 : y < 24 * w ? 1 : 2]);
      const spread = 1 - y / (60 * w);
      s.position.set((Math.random() - 0.5) * 190 * w * spread, y, (Math.random() - 0.5) * 110 * w * spread);
      s.scale.setScalar((70 + Math.random() * 70) * w);
      s.renderOrder = -Math.round(y);
      cloud.add(s);
    }
    cloud.position.set((Math.random() - 0.5) * 5200, 300 + Math.random() * 160, -700 - Math.random() * 3600);
    group.add(cloud);
    clouds.push(cloud);
  }
  const update = (dt: number) => {
    for (const cl of clouds) {
      cl.position.x += dt * 4;
      if (cl.position.x > 2700) cl.position.x -= 5400;
    }
  };
  return { group, update, dispose: () => (tex.dispose(), tones.forEach((t) => t.dispose())) };
}

/* ───────── pivots that follow the ground ───────── */
type PivotRig = { cx: number; cz: number; ch: number; arm: THREE.Group; spans: THREE.Group[]; a0: number; w: number; spray: THREE.Points[] };

/* ───────── scene ───────── */
export function mountFarm(canvas: HTMLCanvasElement) {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 700, 5200);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.5;

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uH: { value: new THREE.Color(SKY) }, uZ: { value: new THREE.Color(ZENITH) } },
      vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 uH; uniform vec3 uZ; varying vec3 vD; void main(){ float t = pow(smoothstep(0.0, 0.4, vD.y), 0.65); gl_FragColor = vec4(mix(uH, uZ, t), 1.0);
#include <colorspace_fragment>
}`,
    }),
  );
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  scene.add(new THREE.HemisphereLight(0xcfe2f5, 0x6a5a3c, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const SUN = new THREE.Vector3(-90, 140, 70);

  const clouds = buildClouds();
  scene.add(clouds.group);
  const birds = buildBirds();
  scene.add(birds.mesh);

  /* the land arrives in three files: the layout, the heightmap and the Blender scenery */
  let L: Layout | null = null;
  let h: (x: number, z: number) => number = () => 0;
  let loaded = false;
  let gone = false;
  const cut = { value: 156 };
  const pivots: PivotRig[] = [];
  const sprayMats: THREE.ShaderMaterial[] = [];

  const files = models();
  const tractor = buildAxion();
  tractor.group.rotation.y = -0.55;
  const roadRig = buildTractorCart();
  const combine = buildCombine();
  const grainCart = buildTractorCart();
  scene.add(tractor.group, roadRig.group, combine.group, grainCart.group);

  // the road the tractor drives: cumulative lengths of its first three legs
  let roadLen: number[] = [];
  const props = new THREE.Group();
  scene.add(props);

  const look = (o: THREE.Object3D) =>
    o.traverse((x) => {
      const mesh = x as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats as THREE.MeshStandardMaterial[]) {
        const l = LOOK[m.name];
        if (!l || m.userData.looked) continue;
        m.userData.looked = true;
        m.color.setHex(l.c);
        m.metalness = l.m ?? 0;
        m.roughness = l.r ?? 0.8;
        m.side = THREE.DoubleSide;
        if (m.name === "H_leaf") sway(m, 0.012, 6);
        if (m.name === "H_frond") sway(m, 0.03, 6);
      }
    });

  Promise.all([
    fetch("/models/hero-layout.json").then((r) => r.json() as Promise<Layout>),
    fetch("/models/hero-height.bin").then((r) => r.arrayBuffer()),
    new GLTFLoader().loadAsync("/models/hero-land.glb"),
  ])
    .then(([layout, buf, gltf]) => {
      if (gone) return;
      L = layout;
      const data = new Uint16Array(buf);
      const { n, x0, z0, size, offset, scale } = layout.height;
      const k = (n - 1) / size;
      h = (x, z) => {
        const fx = Math.min(n - 1.001, Math.max(0, (x - x0) * k)),
          fz = Math.min(n - 1.001, Math.max(0, (z - z0) * k));
        const i = fx | 0,
          j = fz | 0,
          u = fx - i,
          v = fz - j;
        const a = data[j * n + i],
          b = data[j * n + i + 1],
          c = data[(j + 1) * n + i],
          d = data[(j + 1) * n + i + 1];
        return ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / scale - offset;
      };

      const ground = new THREE.Mesh(groundGeometry(-2, 20, h), groundMaterial(layout, cut));
      ground.receiveShadow = true;
      scene.add(ground);
      scene.add(buildBlades(layout, h, small ? 90000 : 240000));

      const land = gltf.scene;
      look(land);
      // scenery stands where Blender put it; the trees, palms and scrub are instanced from their prototypes
      const scenery = land.getObjectByName("Scenery");
      if (scenery) {
        scenery.traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
        });
        scene.add(scenery);
      }
      const plant = (proto: string, list: [number, number, number, number, number][], variant: number, shadows: boolean) => {
        const src = land.getObjectByName(proto);
        if (!src) return;
        const spots = list.filter((p) => p[4] === variant);
        const mt = new THREE.Matrix4(),
          q = new THREE.Quaternion(),
          s = new THREE.Vector3(),
          p = new THREE.Vector3(),
          up = new THREE.Vector3(0, 1, 0);
        src.traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (!mesh.isMesh) return;
          const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, spots.length);
          spots.forEach(([x, z, sc, rot], i) => {
            p.set(x, h(x, z), z);
            q.setFromAxisAngle(up, rot);
            s.setScalar(sc);
            mt.compose(p, q, s);
            inst.setMatrixAt(i, mt);
          });
          inst.castShadow = shadows;
          inst.receiveShadow = true;
          inst.computeBoundingSphere();
          scene.add(inst);
        });
      };
      for (let v = 0; v < 3; v++) {
        plant(`Euc${v}`, layout.place.euc, v, true);
        plant(`Palm${v}`, layout.place.palm, v, true);
        plant(`Scrub${v}`, layout.place.scrub, v, false);
      }

      // the pivots: one per circle, as many spans as fit, walking round on the ground
      const spanProto = land.getObjectByName("PivotSpan")!;
      const centreProto = land.getObjectByName("PivotCentre")!;
      const overProto = land.getObjectByName("PivotOverhang")!;
      layout.fields.forEach(([cx, cz, r], fi) => {
        const nSpans = Math.max(2, Math.round((r - 8) / SPAN));
        const ch = h(cx, cz);
        const root = new THREE.Group();
        root.position.set(cx, ch, cz);
        const centre = centreProto.clone();
        root.add(centre);
        const arm = new THREE.Group();
        root.add(arm);
        const spans: THREE.Group[] = [];
        const spray: THREE.Points[] = [];
        // the hero pivot (left of the road) and the young crop behind are watering; the wheat pivot stands still
        const wet = fi === 0 || fi === 2 || fi === 4;
        for (let i = 0; i < nSpans; i++) {
          const g = new THREE.Group();
          g.add(spanProto.clone());
          if (wet && fi === 0) {
            const N = small ? 300 : 650;
            const geo = new THREE.BufferGeometry();
            const ax = new Float32Array(N * 3),
              seed = new Float32Array(N * 2);
            for (let d = 0; d < N; d++) {
              ax[d * 3] = DROPS[(Math.random() * DROPS.length) | 0];
              ax[d * 3 + 1] = 1.5;
              seed[d * 2] = Math.random();
              seed[d * 2 + 1] = Math.random();
            }
            geo.setAttribute("position", new THREE.BufferAttribute(ax, 3));
            geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 2));
            const sm = sprayMaterial();
            sm.uniforms.uOn.value = 1;
            sprayMats.push(sm);
            const pts = new THREE.Points(geo, sm);
            pts.frustumCulled = false;
            g.add(pts);
            spray.push(pts);
          }
          arm.add(g);
          spans.push(g);
        }
        const over = overProto.clone();
        over.position.x = SPAN;
        spans[spans.length - 1].add(over);
        root.traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
        });
        scene.add(root);
        // the hero pivot starts just to the camera's side of its circle and walks away across the view
        const toCam = Math.atan2(-(26 - cz), 0 - cx);
        const a0 = fi === 0 ? toCam + 0.09 : fi * 1.7;
        const w = fi === 1 ? 0 : (fi % 2 ? -1 : 1) * (fi === 0 ? 0.0016 : 0.0011);
        pivots.push({ cx, cz, ch, arm, spans, a0, w, spray });
      });

      // the farm's own things by the yard: bales, sacks and spares, as on the product pages
      files.load("/models/farm.glb", (part, set) => {
        const at: [string, number, number, number][] = [
          ["Bales", 6.2, 3.5, -0.4],
          ["Sacks", -1.6, 9.5, 0.35],
          ["Spares", 3.4, 12.2, -0.5],
        ];
        for (const [name, x, z, turn] of at) {
          part(name).position.set(x, h(x, z), z);
          part(name).rotation.y = turn;
        }
        props.add(set);
      });

      // big square bales on the cut ring of the wheat field, and a stack ready for the road
      const [fx, fz] = layout.fields[1];
      const baleGeo = new THREE.BoxGeometry(2.4, 0.9, 1.2);
      const baleMat = new THREE.MeshStandardMaterial({ color: 0xd9bd6c, roughness: 0.95 });
      const bales = new THREE.InstancedMesh(baleGeo, baleMat, 90);
      const bm = new THREE.Matrix4(),
        bq = new THREE.Quaternion(),
        bp = new THREE.Vector3(),
        one = new THREE.Vector3(1, 1, 1),
        up = new THREE.Vector3(0, 1, 0);
      let bi = 0;
      for (let ring = 0; ring < 3; ring++)
        for (let i = 0; i < 22; i++) {
          const a = 2.35 + i * 0.028 + ring * 0.011;
          const r = 168 + ring * 18;
          const x = fx + Math.cos(a) * r,
            z = fz + Math.sin(a) * r;
          bp.set(x, h(x, z) + 0.45, z);
          bq.setFromAxisAngle(up, -a + Math.PI / 2 + (Math.random() - 0.5) * 0.2);
          bm.compose(bp, bq, one);
          bales.setMatrixAt(bi++, bm);
        }
      // a stack of 24 beside the road
      const sx = 34,
        sz = -110;
      for (let i = 0; i < 24 && bi < 90; i++) {
        const lay = Math.floor(i / 8),
          j = i % 8;
        const x = sx + (j % 2) * 2.45,
          z = sz + Math.floor(j / 2) * 1.22;
        bp.set(x, h(sx, sz) + 0.45 + lay * 0.9, z);
        bq.setFromAxisAngle(up, 0.2);
        bm.compose(bp, bq, one);
        bales.setMatrixAt(bi++, bm);
      }
      bales.count = bi;
      bales.castShadow = bales.receiveShadow = true;
      scene.add(bales);
      files.load("/models/autostack.glb", (_, set) => {
        set.position.set(sx + 9, h(sx + 9, sz - 6), sz - 6);
        set.rotation.y = 1.1;
        scene.add(set);
      });

      tractor.group.position.set(-7.2, h(-7.2, 2.5), 2.5);
      const R = layout.road;
      roadLen = [0];
      for (let i = 0; i < 3; i++) roadLen.push(roadLen[i] + Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]));
      loaded = true;
    })
    .catch(() => {});

  const anchors: FarmAnchor[] = [
    { id: "tractors", pos: new THREE.Vector3(-7.2, 3.6, 2.5), label: [0, 1.6] },
    { id: "irrigation", pos: new THREE.Vector3() },
    { id: "bales", pos: new THREE.Vector3(6.2, 1.6, 3.5), label: [3.4, 0.2] },
    { id: "seeds", pos: new THREE.Vector3(-1.6, 1.15, 9.5), label: [0, 1.6] },
    { id: "parts", pos: new THREE.Vector3(3.4, 1.2, 12.2), label: [0, 1.4] },
  ];

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 7000);
  const size = () => {
    const w = canvas.clientWidth,
      hh = canvas.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh;
    camera.fov = w / hh < 1 ? 58 : 38;
    camera.updateProjectionMatrix();
  };
  size();
  window.addEventListener("resize", size);

  // a vehicle at distance s along the road, on the ground, facing along it
  const onRoad = (s: number, g: THREE.Object3D) => {
    const R = L!.road;
    let i = 0;
    while (i < 2 && s > roadLen[i + 1]) i++;
    const t = (s - roadLen[i]) / (roadLen[i + 1] - roadLen[i]);
    const dx = R[i + 1][0] - R[i][0],
      dz = R[i + 1][1] - R[i][1];
    const len = Math.hypot(dx, dz);
    // keep to the right-hand side of the track
    const x = R[i][0] + dx * t + (-dz / len) * -1.4,
      z = R[i][1] + dz * t + (dx / len) * -1.4;
    g.position.set(x, h(x, z), z);
    g.rotation.y = Math.atan2(-dz, dx);
  };
  const onCircle = (cx: number, cz: number, r: number, a: number, g: THREE.Object3D) => {
    const x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r;
    g.position.set(x, h(x, z), z);
    // travelling anticlockwise as seen from above (a decreasing in these axes)
    g.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
  };

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const P0 = { pos: new THREE.Vector3(-3, 10, 72), look: new THREE.Vector3(-55, 3, -150) };
  const P1 = { pos: new THREE.Vector3(-0.5, 2.4, 27), look: new THREE.Vector3(0, 1.2, 2) };
  let last = 0;
  let frames = 0;
  const px1 = new Uint8Array(4);

  /**
   * k: the hero's scroll position (0.4 resting at the top of the page → 0.95 at the end of the push-in).
   * frame: where the view's centre sits on the canvas (cx / cy, fractions), how far the camera is pulled back (back).
   * Returns screen positions (px) of the product anchors.
   */
  const update = (k: number, t: number, _sx: number, _sy: number, frame?: { cx: number; tilt: number; back?: number; cy?: number }) => {
    if (canvas.width !== Math.round(canvas.clientWidth * renderer.getPixelRatio())) size();
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    time.value = t;
    drift.value.set(t * 4, 0);
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    const fcx = frame?.cx ?? 0.5,
      fcy = frame?.cy ?? 0.5;
    if (Math.abs(fcx - 0.5) > 0.001 || Math.abs(fcy - 0.5) > 0.001) camera.setViewOffset(cw, ch, -(fcx - 0.5) * cw, -(fcy - 0.5) * ch, cw, ch);
    else if (camera.view?.enabled) camera.clearViewOffset();

    // from the wide view over the farm down to eye level by the yard, then a slow push-in
    const a = easeIO(smooth(0.4, 0.72, k));
    const push = smooth(0.62, 0.95, k);
    camPos.lerpVectors(P0.pos, P1.pos, a);
    camLook.lerpVectors(P0.look, P1.look, a);
    camPos.z -= push * 5;
    camPos.y -= push * 0.15;
    const back = frame?.back ?? 0;
    camPos.z += back;
    camPos.y += back * 0.12 + h(camPos.x, camPos.z);
    camLook.y += h(camLook.x, camLook.z) * (1 - a);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    skyDome.position.copy(camPos);

    // the sun's shadows cover the stretch of land in front of the camera
    tmp.copy(camLook).sub(camPos).setY(0).normalize().multiplyScalar(45).add(camPos);
    tmp.y = h(tmp.x, tmp.z);
    sun.target.position.copy(tmp);
    sun.position.copy(tmp).add(SUN);

    clouds.update(dt);
    birds.update(t);
    for (const sm of sprayMats) {
      sm.uniforms.uTime.value = t;
      sm.uniforms.uPx.value = renderer.getPixelRatio() * (ch / 900);
    }

    if (loaded && L) {
      // pivots walk round; each span hangs between towers that ride the ground
      for (const pv of pivots) {
        const ang = pv.a0 + pv.w * t + (pv === pivots[0] ? (k - 0.4) * 0.22 : 0);
        pv.arm.rotation.y = ang;
        const c = Math.cos(ang),
          s = Math.sin(ang);
        let prev = 0;
        pv.spans.forEach((g, i) => {
          const r = (i + 1) * SPAN;
          const next = h(pv.cx + c * r, pv.cz - s * r) - pv.ch;
          g.position.set(i * SPAN, prev, 0);
          g.rotation.z = Math.atan2(next - prev, SPAN);
          prev = next;
        });
      }
      // the outermost tower of the hero pivot carries the irrigation name
      const p0 = pivots[0];
      if (p0) {
        const ang = p0.arm.rotation.y;
        const r = p0.spans.length * SPAN - SPAN * 0.5;
        const x = p0.cx + Math.cos(ang) * r,
          z = p0.cz - Math.sin(ang) * r;
        anchors[1].pos.set(x, h(x, z) + 4.6, z);
      }
      // tractor and trailer up the road to the yard, then back round
      const total = roadLen[3];
      const s = (t * 5.5 + 60) % total;
      onRoad(s, roadRig.group);
      roadRig.wheels.forEach((w) => (w.rotation.z = -s / 0.85));
      // the combine works round the wheat; its grain cart runs alongside on the cut side
      const [fx, fz] = L.fields[1];
      const ca = 2.75 - t * (1.6 / 150);
      onCircle(fx, fz, 150, ca, combine.group);
      combine.wheels.forEach((w) => (w.rotation.z = -t * 2.2));
      if (combine.reel) combine.reel.rotation.z = -t * 3;
      onCircle(fx, fz, 160, ca + 0.035, grainCart.group);
      grainCart.wheels.forEach((w) => (w.rotation.z = -t * 2));
      for (const an of anchors) if (an.id !== "irrigation") an.pos.y = h(an.pos.x, an.pos.z) + (an.id === "tractors" ? 3.6 : an.id === "bales" ? 1.6 : 1.2);
    }
    files.blink(t);

    renderer.render(scene, camera);
    // every few frames, note the colours along the header's line (40px down) so the header can match them
    if (++frames % 12 === 0) {
      const gl = renderer.getContext();
      const W = gl.drawingBufferWidth,
        H = gl.drawingBufferHeight;
      const yy = Math.max(0, H - Math.round(40 * renderer.getPixelRatio()));
      const cols: string[] = [];
      for (let i = 0; i < 9; i++) {
        gl.readPixels(Math.round(((i + 0.5) / 9) * (W - 1)), yy, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
        cols.push(`${px1[0]},${px1[1]},${px1[2]}`);
      }
      canvas.dataset.line = cols.join(";");
    }
    const w = cw,
      hh = ch;
    const proj = (y: number) => {
      tmp.y = y;
      tmp.project(camera);
      return { x: (tmp.x * 0.5 + 0.5) * w, y: (-tmp.y * 0.5 + 0.5) * hh, on: tmp.z < 1 && loaded };
    };
    return anchors.map((an) => {
      tmp.copy(an.pos);
      const top = proj(an.pos.y);
      tmp.copy(an.pos);
      tmp.x += an.label?.[0] ?? 0;
      tmp.z += an.label?.[1] ?? 0;
      const base = proj(h(tmp.x, tmp.z));
      return { id: an.id, ...top, bx: base.x, by: base.y };
    });
  };

  const dispose = () => {
    gone = true;
    for (const m of [tractor, roadRig, combine, grainCart]) m.dispose();
    files.stop();
    clouds.dispose();
    window.removeEventListener("resize", size);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
  return { update, dispose, ready: () => loaded };
}
