import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { models } from "@/components/three/glb";
import { sprayMaterial } from "@/components/farm/models";

/*
 * The field chain: alfalfa land that fills the screen. A pivot waters it; then the machines drive in one after another
 * from behind, in the order the crop meets them, and each leaves its work on the ground as it comes. Once in, they hold
 * their places and the ground runs back under them. Metres; the machines face +x, the crop travels toward -x.
 */
const V = 2; // working speed, m/s
const LANE = 4.75; // half the width of the strip the machines work; the crop stands on either side of it
const PIVOT_Z = 6.5; // the pivot's last tower, with its overhang on this side and the spans running away on the other
const SPANS = 4;
const PIVOT_X = 33;
const MOW_X = 9, // each tractor's rear axle
  RAKE_X = -15,
  BALE_X = -41,
  STACK_X = -69;
const CUT_F = MOW_X + 4.9, // where the front mower and the two rear wings cut
  CUT_R = MOW_X - 2.6;
const LINER_X = RAKE_X - 4.26;
const MARK_X = BALE_X - 4.8,
  MARK_Z = -0.62; // the pick-up runs on the windrow (z = 0), the chamber beside it
const PICK_X = MARK_X + 0.1;
const AUTO_X = STACK_X - 5.62,
  BALE_Z = MARK_Z - 0.5,
  AUTO_Z = BALE_Z - 1.55;

/* camera stops: 0 the pivot alone on the land, 1-5 each machine, 6 all of them at work */
type Shot = { t: [number, number, number]; az: number; el: number; d: number };
const SHOTS: Shot[] = [
  { t: [28, 0, -3], az: 0.86, el: 0.42, d: 66 },
  { t: [PIVOT_X - 2, 1.3, 1], az: 0.92, el: 0.42, d: 44 },
  { t: [MOW_X + 1, 0.6, 0], az: 0.92, el: 0.44, d: 41 },
  { t: [LINER_X + 2.5, 0.4, 0], az: 0.94, el: 0.48, d: 41 },
  { t: [MARK_X + 1.6, 0.8, 0], az: 0.96, el: 0.42, d: 38 },
  { t: [AUTO_X + 4, 1, -0.6], az: 0.98, el: 0.42, d: 41 },
  { t: [-14, 0, 0], az: 0.68, el: 0.46, d: 142 },
];
/** the last stop: every machine in view */
export const LAST_STOP = SHOTS.length - 1;
/** the points the page pins its labels to: over each machine in the last view, its name plate at its own stop, then what goes in and what comes out */
const PINS: Record<string, [number, number, number]> = {
  m1: [PIVOT_X, 4.6, PIVOT_Z],
  m2: [MOW_X + 0.6, 3.7, 0],
  m3: [LINER_X + 3, 3.4, 0],
  m4: [MARK_X + 3.2, 3.6, -1],
  m5: [AUTO_X + 1, 4, -1.8],
  id1: [PIVOT_X, 4.6, PIVOT_Z],
  id2: [MOW_X - 4.6, 1.7, -0.4],
  id3: [LINER_X, 2.2, -0.5],
  id4: [MARK_X - 1.6, 2, MARK_Z],
  id5: [AUTO_X - 1.4, 3.5, AUTO_Z],
  in1: [PIVOT_X + 7, 0.2, 5],
  out1: [PIVOT_X - 13, 0.7, 2],
  in2: [CUT_F + 3, 0.7, 3.4],
  out2: [MOW_X - 6.6, 0.3, 3],
  in3: [LINER_X + 7, 0.3, 3],
  out3: [LINER_X - 4.6, 0.5, 0.4],
  in4: [PICK_X + 3.4, 0.5, 0.5],
  out4: [MARK_X - 7, 0.4, BALE_Z],
  in5: [AUTO_X + 6.8, 0.4, BALE_Z],
  out5: [AUTO_X - 5.6, 0.2, 2],
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const f1 = (n: number) => n.toFixed(3);

const NOISE = /* glsl */ `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }`;
/** the line where the crop is cut: further ahead in the middle, where the front mower runs */
const CUT = /* glsl */ `uniform vec4 uO; uniform vec2 uC; uniform float uS;
  float cutLine(float z){ return (abs(z) < 1.72 ? ${f1(CUT_F)} : ${f1(CUT_R)}) + uO.x; }
  // the pivot's towers leave a track behind them
  float rut(float x, float z){ return (1.0 - smoothstep(0.22, 0.42, abs(mod(z - ${f1(PIVOT_Z)} + 19.2, 38.4) - 19.2))) * step(x, ${f1(PIVOT_X)}) * step(z, 8.0); }`;
/** what the land's shaders share: distance run, time, the spot looked at, how far each machine still has to come */
type Land = { uS: { value: number }; uT: { value: number }; uC: { value: THREE.Vector2 }; uO: { value: THREE.Vector4 } };

/** plants carried along by the ground, scattered over a patch (lx by lz) that follows the camera: each keeps its place on
 *  the land and wraps round the patch. `vertex` sets hS (height), wS (width), off (a shift) and col from X, Z, the seed R
 *  and E, which falls to 0 at the edge of the patch. lz 0: the plants stay in the machines' lane */
function flow(geo: THREE.BufferGeometry, n: number, lx: number, lz: number, land: Land, vertex: string) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = geo.index;
  for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.attributes[k]);
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([((i + Math.random()) / n) * lx, lz ? Math.random() * lz : (Math.random() * 2 - 1) * LANE, Math.random() * Math.PI * 2, Math.random()], i * 4);
  g.setAttribute("aI", new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.customProgramCacheKey = () => vertex; // each plant has its own shader
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, land);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 aI; uniform float uT; varying vec3 vC;\n${CUT}`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(vec3(0.25, 1.0, 0.35));")
      .replace(
        "#include <begin_vertex>",
        `float rx = mod(aI.x - uS - uC.x, ${f1(lx)}) - ${f1(lx / 2)}, X = uC.x + rx, R = aI.w;
        ${lz ? `float rz = mod(aI.y - uC.y, ${f1(lz)}) - ${f1(lz / 2)}, Z = uC.y + rz;` : "float rz = 0.0, Z = aI.y;"}
        float E = 1.0 - smoothstep(0.5, 1.0, max(abs(rx) / ${f1(lx / 2)}, abs(rz) / ${f1((lz || 1) / 2)}));
        float hS = 1.0, wS = 1.0; vec3 off = vec3(0.0), col = vec3(1.0);
        float ty = position.y;
        ${vertex}
        float ca = cos(aI.z), sa = sin(aI.z);
        vec3 transformed = vec3((ca * position.x + sa * position.z) * wS, position.y * hS, (-sa * position.x + ca * position.z) * wS);
        transformed += vec3(X, 0.0, Z) + off;
        vC = pow(col, vec3(2.2));`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vC;")
      .replace("vec4 diffuseColor = vec4( diffuse, opacity );", "vec4 diffuseColor = vec4( vC, opacity );")
      // both faces of a leaf take the light the same way
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;");
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

const flat = (parts: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
  g.deleteAttribute("uv");
  return g;
};
/** a clump of alfalfa, 1 m tall and about as wide: leaning stems ending in leaves, kept light because thousands are drawn */
function alfalfa(stems: number, leaves: number) {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < stems; k++) {
    const a = Math.random() * Math.PI * 2,
      r = Math.sqrt(Math.random()) * 0.4,
      H = 0.7 + Math.random() * 0.3;
    for (let j = 0; j < leaves; j++) {
      const y = H * (0.35 + (0.65 * (j + Math.random() * 0.6)) / leaves);
      const leaf = new THREE.PlaneGeometry(1, 1);
      // pointed at both ends: left, top, bottom, right
      (leaf.attributes.position as THREE.BufferAttribute).copyArray([-0.11, 0, 0, 0.01, 0.055, 0, -0.01, -0.055, 0, 0.12, 0, 0]);
      leaf.translate(0.08, 0, 0);
      leaf.rotateX(-Math.PI / 2 + (Math.random() - 0.5) * 1.1);
      leaf.rotateZ((Math.random() - 0.3) * 0.7);
      leaf.rotateY(j * 2.4 + a);
      leaf.translate(Math.cos(a) * (r + 0.08 * y), y, Math.sin(a) * (r + 0.08 * y));
      parts.push(leaf);
    }
  }
  return flat(parts);
}
/** cut stalks standing a few centimetres high */
function stubbleTuft() {
  return flat(
    Array.from({ length: 6 }, () => {
      const g = new THREE.PlaneGeometry(0.022, 1);
      g.translate(0, 0.5, 0);
      g.rotateZ((Math.random() - 0.5) * 0.7);
      g.rotateY(Math.random() * Math.PI);
      g.translate((Math.random() - 0.5) * 0.36, 0, (Math.random() - 0.5) * 0.36);
      return g;
    }),
  );
}
/** a handful of cut hay lying loose */
function hayTuft() {
  return flat(
    Array.from({ length: 18 }, () => {
      const g = new THREE.PlaneGeometry(0.34 + Math.random() * 0.26, 0.03);
      g.rotateX(Math.random() * Math.PI);
      g.rotateZ((Math.random() - 0.5) * 0.9);
      g.rotateY(Math.random() * Math.PI);
      g.translate((Math.random() - 0.5) * 0.4, 0.05 + Math.random() * 0.13, (Math.random() - 0.5) * 0.4);
      return g;
    }),
  );
}

/** pressed straw with its two strings */
function baleTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#c9a45c";
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = Math.random() < 0.5 ? "rgba(238,200,128,.5)" : "rgba(140,92,34,.38)";
    g.lineWidth = 0.6 + Math.random();
    const x = Math.random() * 128,
      y = Math.random() * 128;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 10, y + 6 + Math.random() * 16);
    g.stroke();
  }
  g.fillStyle = "rgba(196,92,44,.8)"; // the orange twine
  for (const y of [38, 88]) g.fillRect(0, y, 128, 2.5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export type ChainPin = { id: string; x: number; y: number };

export function mountChain(canvas: HTMLCanvasElement) {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.75 : 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  // the far land pales a little into the morning haze
  const haze = new THREE.Fog(0xb4bf86, 60, 300);
  scene.fog = haze;
  scene.background = haze.color;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0xf2f3ea, 0x9c8a63, 1.5));
  const sun = new THREE.DirectionalLight(0xfff0d4, 2.9);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const s = { value: 0 }, // how far the field has run back
    time = { value: 0 };
  const land: Land = { uS: s, uT: time, uC: { value: new THREE.Vector2() }, uO: { value: new THREE.Vector4() } };
  const PATCH_X = small ? 58 : 76,
    PATCH_Z = small ? 46 : 58;

  /* the land: one plane that shows every state of the field */
  const soil = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.3 });
  soil.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, land);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vP;\n${NOISE}\n${CUT}`).replace(
      "#include <color_fragment>",
      `{
      float x = vP.x, z = vP.z; vec2 q = vec2(x + uS, z), q2 = mat2(0.8, -0.6, 0.6, 0.8) * q;
      float n = vn(q * 1.3) * 0.6 + vn(q2 * 5.0) * 0.4, fine = vn(q2 * 16.0);
      float broad = vn(q * 0.07) * 0.6 + vn(q2 * 0.21) * 0.4;
      // dry sand, with the wind's ripples
      vec3 dry = mix(vec3(0.83, 0.71, 0.52), vec3(0.73, 0.60, 0.42), n * 0.6 + broad * 0.5);
      dry *= 0.96 + 0.05 * sin(q.x * 5.0 + 3.0 * vn(q * 0.6) + q.y * 1.4);
      vec3 wet = mix(vec3(0.42, 0.31, 0.20), vec3(0.34, 0.25, 0.15), n);
      // the sprinklers darken the soil
      float w = 1.0 - smoothstep(${f1(PIVOT_X - 1.4)}, ${f1(PIVOT_X + 1.6)}, x + (n - 0.5) * 1.6);
      vec3 c = mix(dry, wet, w);
      // the standing crop: shade under the plants near by, the colour of the plants themselves further off
      float grow = 1.0 - smoothstep(${f1(PIVOT_X - 12)}, ${f1(PIVOT_X - 1.5)}, x + (n - 0.5) * 3.0);
      float e = smoothstep(0.4, 0.95, max(abs(x - uC.x) / ${f1(PATCH_X / 2)}, abs(z - uC.y) / ${f1(PATCH_Z / 2)}));
      float tuft = vn(q * 2.6) * 0.5 + vn(q2 * 6.5) * 0.5;
      vec3 under = mix(vec3(0.13, 0.22, 0.065), vec3(0.20, 0.31, 0.095), n);
      vec3 over = mix(vec3(0.135, 0.245, 0.065), vec3(0.27, 0.42, 0.12), clamp(tuft * 1.3 + broad * 0.5 - 0.5, 0.0, 1.0));
      vec3 green = mix(under, over, e);
      c = mix(c, green, grow * 0.94);
      c = mix(c, vec3(0.31, 0.24, 0.14), rut(x, z) * 0.8);
      // the cut lane
      float cutf = (1.0 - smoothstep(-0.25, 0.25, x - cutLine(z))) * (1.0 - smoothstep(${f1(LANE - 0.12)}, ${f1(LANE + 0.12)}, abs(z) + (n - 0.5) * 0.3));
      float rows = 0.5 + 0.5 * sin(z * 34.0 + n * 2.0);
      vec3 stub = mix(vec3(0.76, 0.69, 0.47), vec3(0.67, 0.61, 0.38), n) * (0.9 + 0.12 * rows);
      c = mix(c, stub, cutf);
      c *= 0.9 + 0.2 * fine;
      diffuseColor.rgb = pow(c, vec3(2.2)); }`,
    );
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), soil);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* the crop, as each stretch of the land has it */
  const k = small ? 0.5 : 1;
  scene.add(
    // standing alfalfa: sprouts ahead of the pivot, tall by the time the mower reaches it
    flow(alfalfa(9, 4), Math.round(PATCH_X * PATCH_Z * (small ? 2.6 : 3.6)), PATCH_X, PATCH_Z, land, `
      float grow = 1.0 - smoothstep(${f1(PIVOT_X - 11)}, ${f1(PIVOT_X + 0.5)}, X + (R - 0.5) * 2.0);
      float keep = smoothstep(0.0, 0.3, E - fract(R * 13.7) * 0.75);
      hS = mix(0.07, 0.6 + 0.2 * R, grow) * keep; wS = mix(0.24, 1.15, grow) * keep;
      if (R > 0.35 + grow) { hS = 0.0; wS = 0.0; }
      float edge = abs(Z) - ${f1(LANE)};
      if (edge < 0.15 && X < cutLine(Z)) { hS = 0.0; wS = 0.0; }
      if (rut(X, Z) > 0.3) { hS *= 0.12; }
      float sway = sin(uT * 1.6 + X * 0.35 + Z * 0.5 + R * 2.0) * 0.07 * ty * ty * grow;
      off.x = sway; off.z = sway * 0.5;
      vec3 young = vec3(0.56, 0.66, 0.30), full = mix(vec3(0.25, 0.43, 0.13), vec3(0.38, 0.56, 0.18), R);
      col = mix(young, full, grow) * mix(0.42, 1.12, ty);
      // some plants are in flower
      if (R > 0.9 && ty > 0.86) col = mix(col, vec3(0.50, 0.38, 0.66), 0.7 * grow);`),
  );
  // stubble behind the mower
  const stubble = flow(stubbleTuft(), Math.round(9500 * k), PATCH_X, 0, land, `
      hS = X < cutLine(Z) ? (0.05 + 0.05 * R) * E : 0.0;
      col = mix(vec3(0.82, 0.75, 0.50), vec3(0.68, 0.66, 0.38), R) * mix(0.65, 1.1, ty);`);
  // the cut hay: three swaths behind the mower, raked into one windrow, gone where the baler picks it up
  const hay = flow(hayTuft(), Math.round(11500 * k), PATCH_X * 1.25, 0, land, `
      float lane = floor(R * 3.0) - 1.0, u = fract(R * 3.0), h2 = fract(R * 37.7);
      float spread = Z / ${f1(LANE)};
      float zs = lane * 3.05 + spread * 0.85;
      float hump = 1.0 - spread * spread;
      float ys = 0.05 + 0.16 * hump * h2;
      // the rotors turn it in to the middle
      float m = smoothstep(${f1(LINER_X + 1.7)}, ${f1(LINER_X - 1.7)}, X - uO.y);
      float zw = spread * 0.72 + (u - 0.5) * 0.2, yw = 0.06 + 0.5 * hump * h2;
      off.z = mix(zs, zw, m) - Z;
      off.y = mix(ys, yw, m) + sin(m * 3.1416) * 0.22 * h2;
      off.x = sin(m * 3.1416) * (h2 - 0.5) * 0.8;
      float cl = uO.x + (lane == 0.0 ? ${f1(CUT_F - 0.7)} : ${f1(CUT_R - 1.6)});
      float show = X < cl ? 1.0 : 0.0;
      // up into the pick-up
      float lift = 1.0 - smoothstep(${f1(PICK_X)}, ${f1(PICK_X + 0.8)}, X - uO.z);
      off.y += lift * 0.35; show *= 1.0 - smoothstep(0.5, 1.0, lift);
      hS = show; wS = 1.05 * show;
      col = mix(vec3(0.36, 0.49, 0.18), vec3(0.55, 0.59, 0.27), clamp((${f1(CUT_F)} - X) / 56.0 + (h2 - 0.5) * 0.5, 0.0, 1.0)) * (0.72 + 0.45 * u);`);
  scene.add(stubble, hay);

  /* the machines */
  const files = models();
  const loadedParts = { machines: false, pivot: false };
  // mower, rake, baler, stacker: each a tractor with its machine, moved as one while it drives in
  const rigs = Array.from({ length: 4 }, () => ({ group: new THREE.Group(), rear: [] as THREE.Object3D[], front: [] as THREE.Object3D[] }));
  for (const g of rigs) {
    g.group.visible = false;
    scene.add(g.group);
  }
  const part: Record<string, THREE.Object3D | undefined> = {};
  files.load("/models/hero-chain.glb", (get) => {
    const own = ["Disco", "Liner", "Markant", "Autostack"].map((n) => get(n));
    const proto = get("Tractor");
    const spots: [number, number][] = [
      [MOW_X, 0],
      [RAKE_X, 0],
      [BALE_X, MARK_Z - 0.84],
      [STACK_X, AUTO_Z - 0.22],
    ];
    spots.forEach(([x, z], i) => {
      const t = proto.clone();
      t.position.set(x, 0, z);
      rigs[i].group.add(t);
      t.traverse((o) => {
        if (/^Tractor_WheelR[NF]$/.test(o.name)) rigs[i].rear.push(o);
        if (/^Tractor_WheelF[NF]$/.test(o.name)) rigs[i].front.push(o);
      });
    });
    own[0].position.set(MOW_X, 0, 0);
    own[1].position.set(LINER_X, 0, 0);
    own[2].position.set(MARK_X, 0, MARK_Z);
    own[3].position.set(AUTO_X, 0, AUTO_Z);
    own.forEach((o, i) => {
      rigs[i].group.add(o);
      o.traverse((c) => (part[c.name] = c));
    });
    loadedParts.machines = true;
  });

  /* a Western pivot: its last span with the overhang on this side, the other spans running away across the land */
  const pivotWheels: THREE.Object3D[] = [];
  const LAST = 38.4; // the length of a span; its tower stands at the end
  const span = new THREE.Group();
  span.rotation.y = -Math.PI / 2;
  span.position.set(PIVOT_X, 0, PIVOT_Z - LAST);
  scene.add(span);
  files.load("/models/cp600.glb", (get) => {
    for (const n of ["Span", "Drops", "Tower", "DriveShafts", "GearMotor", "WheelNear", "WheelFar", "Overhang"]) {
      const o = get(n);
      if (!o) continue;
      span.add(o);
      if (n.startsWith("Wheel")) pivotWheels.push(o);
      if (n === "Overhang") continue;
      for (let i = 1; i < SPANS; i++) {
        const c = o.clone();
        c.position.x -= LAST * i;
        c.traverse((m) => (m.castShadow = i < 2));
        span.add(c);
        if (n.startsWith("Wheel")) pivotWheels.push(c);
      }
    }
    loadedParts.pivot = true;
  });
  const own = Array.from({ length: 13 }, (_, i) => 2.1 + i * 2.96);
  const heads = [...own.map((x) => x - LAST), ...own, 40.58, 43.54];
  const per = small ? 160 : 340;
  const sp = new Float32Array(heads.length * per * 3),
    sd = new Float32Array(heads.length * per * 2);
  heads.forEach((x, i) => {
    for (let j = 0; j < per; j++) {
      sp.set([x, 1.5, 0], (i * per + j) * 3);
      sd.set([Math.random(), Math.random()], (i * per + j) * 2);
    }
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  sg.setAttribute("aSeed", new THREE.BufferAttribute(sd, 2));
  const spray = new THREE.Points(sg, sprayMaterial());
  spray.material.uniforms.uOn.value = 1;
  spray.frustumCulled = false;
  span.add(spray);
  const mist = new THREE.MeshBasicMaterial({ color: 0xeaf5fb, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const cone = new THREE.ConeGeometry(1.7, 1.35, 28, 1, true);
  cone.translate(0, -0.675, 0);
  for (const x of heads) {
    const c = new THREE.Mesh(cone, mist);
    c.position.set(x, 1.5, 0);
    span.add(c);
  }

  /* small square bales: out of the MARKANT, along the ground, up the AutoStack's pick-up and into its load */
  const tex = baleTexture();
  const baleMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, envMapIntensity: 0.3 });
  const baleGeo = new RoundedBoxGeometry(0.92, 0.36, 0.46, 2, 0.04);
  const LIVE = 30,
    LOAD = 118;
  const bales = new THREE.InstancedMesh(baleGeo, baleMat, LIVE),
    stack = new THREE.InstancedMesh(baleGeo, baleMat, LOAD); // rides with the stacker
  for (const b of [bales, stack]) {
    b.castShadow = b.receiveShadow = true;
    b.frustumCulled = false;
  }
  scene.add(bales);
  rigs[3].group.add(stack);
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    p3 = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1),
    none = new THREE.Vector3(0, 0, 0);
  // the load, from the back of the bed forward, as the machine packs it
  const load: THREE.Matrix4[] = [];
  for (let col = 0; col < 5; col++)
    for (let row = 0; row < 5; row++)
      for (let lay = 0; lay < 5 && load.length < LOAD; lay++) {
        e.set(0, (Math.random() - 0.5) * 0.04, 0);
        load.push(new THREE.Matrix4().compose(p3.set(AUTO_X - 3.07 + col * 0.93, 1.1 + lay * 0.365, AUTO_Z + 0.94 - row * 0.47), q.setFromEuler(e), one));
      }
  const GAP = 4.2, // metres of field between bales
    OUT_X = MARK_X - 3.55,
    UP_X = AUTO_X + 3.15;
  /** every bale keeps its place on the land: x tells whether it is still in the baler, on the ground or on its way up */
  const moveBales = (run: number, baler: number, stacker: number) => {
    const first = Math.floor((run + OUT_X + baler + 1) / GAP);
    for (let i = 0; i < LIVE; i++) {
      const x = (first - i) * GAP - run;
      const out = OUT_X + baler - x, // metres since it left the chamber
        up = UP_X + stacker - x; // metres since the pick-up reached it
      let show = true,
        tilt = 0;
      if (up < 0) {
        const drop = clamp(out / 0.84);
        p3.set(x, 0.86 - 0.67 * drop * drop, BALE_Z);
        tilt = 0.5 * Math.sin(drop * Math.PI);
      } else {
        const a = clamp(up / 2.8),
          b = clamp((up - 2.8) / 2.4);
        p3.set(UP_X + stacker - 1.65 * a - 0.5 * b, 0.19 + 1.05 * a, BALE_Z - 1.3 * b);
        tilt = -0.55 * Math.sin(a * Math.PI);
        show = b < 1;
      }
      bales.setMatrixAt(i, m4.compose(p3, q.setFromEuler(e.set(0, 0, tilt)), show ? one : none));
    }
    // each bale that arrives adds one to the load; a full bed starts again part loaded
    const full = 60 + (Math.max(0, Math.floor((run + UP_X + stacker - 5.2) / GAP)) % (LOAD - 60));
    for (let i = 0; i < LOAD; i++) stack.setMatrixAt(i, i < full ? load[i] : m4.compose(p3, q, none));
    stack.instanceMatrix.needsUpdate = true;
    bales.instanceMatrix.needsUpdate = true;
  };

  /* MARKANT's crank, rod and ram */
  const ram = (a: number) => {
    const [cr, rod, rm] = [part.Markant_Crank, part.Markant_Conrod, part.Markant_Ram];
    if (!cr || !rod || !rm) return;
    const r = 0.2,
      len = Math.hypot(0.6, 0.02);
    const px = 1.3 - r * Math.cos(a),
      py = 1.02 - r * Math.sin(a);
    const x = px - Math.sqrt(len * len - (py - 1) ** 2);
    cr.rotation.z = a;
    rod.position.x = x;
    rod.rotation.z = Math.atan2(py - 1, px - x) - Math.atan2(0.02, 0.6);
    rm.userData.x ??= rm.position.x;
    rm.position.x = rm.userData.x + x - 0.5;
  };

  const camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
  const tgt = new THREE.Vector3();
  const pins: ChainPin[] = Object.keys(PINS).map((id) => ({ id, x: 0, y: 0 }));
  let last = -1;
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const sz = renderer.getSize(new THREE.Vector2());
    if (w && h && (sz.x !== w || sz.y !== h)) renderer.setSize(w, h, false);
    return { w, h };
  };

  return {
    ready: () => loadedParts.machines && loadedParts.pivot,
    /** f: camera stop (0 the pivot … 6 the whole chain), t: seconds, cx/cy: where the subject sits on the screen,
     *  flip: seen from the other end, so the chain runs right to left */
    update(f: number, t: number, cx: number, cy: number, flip: boolean) {
      const { w, h } = resize();
      if (!w || !h) return pins;
      const dt = last < 0 ? 0 : clamp(t - last, 0, 0.1);
      last = t;
      time.value += dt;
      const T = time.value + 40; // already well into the job
      s.value = T * V;

      // each machine drives in from behind while the page scrolls to its stop, working as it comes
      const away = rigs.map((rig, i) => {
        const come = clamp((f - (i + 1.04)) / 0.92);
        const x = -100 * Math.pow(1 - come, 1.7);
        rig.group.visible = come > 0.001;
        rig.group.position.x = x;
        for (const o of rig.rear) o.rotation.z = -(s.value + x) / 0.98;
        for (const o of rig.front) o.rotation.z = -(s.value + x) / 0.76;
        return x;
      });
      land.uO.value.set(away[0], away[1], away[2], away[3]);
      if (!rigs[0].group.visible) land.uO.value.x = -400; // nothing is cut yet
      for (const o of pivotWheels) o.rotation.x = s.value / 0.63;
      const turn = (n: string, ax: "x" | "y" | "z", v: number) => {
        const o = part[n];
        if (o) o.rotation[ax] = v;
      };
      turn("Liner_RotorN", "y", -T * 3.4);
      turn("Liner_RotorF", "y", T * 3.4);
      turn("Markant_Pickup", "z", -T * 7);
      turn("Markant_Fork", "z", 0.16 * Math.sin(T * 5));
      turn("Markant_Flywheel", "x", T * 9);
      turn("Markant_WheelN", "z", -(s.value + away[2]) / 0.45);
      turn("Markant_WheelF", "z", -(s.value + away[2]) / 0.45);
      turn("Markant_GaugeN", "z", -(s.value + away[2]) / 0.2);
      for (const n of ["N0", "N1", "F0", "F1"]) turn(`Autostack_Wheel${n}`, "z", -(s.value + away[3]) / 0.52);
      ram(T * 5);
      bales.visible = rigs[2].group.visible;
      if (bales.visible) moveBales(s.value, away[2], rigs[3].group.visible ? away[3] : -400);
      spray.material.uniforms.uTime.value = T;

      /* camera: from stop to stop */
      const i = Math.min(SHOTS.length - 2, Math.max(0, Math.floor(f))),
        r = clamp(f - i);
      const A = SHOTS[i],
        B = SHOTS[i + 1];
      const mix = (a: number, b: number) => a + (b - a) * r;
      // a narrow screen needs more distance for the same width of field, and looks further along it, from lower down
      const asp = w / h;
      const wide = clamp((1.6 - asp) / 1.1),
        whole = clamp(f - 5); // 1 on the last view, the whole chain
      tgt.set(mix(A.t[0], B.t[0]), mix(A.t[1], B.t[1]), mix(A.t[2], B.t[2]));
      tgt.x -= wide * 9 * whole;
      if (!flip) tgt.x -= wide * 7 * clamp(1 - f); // the pivot stands clear of the headline
      if (flip) tgt.x -= 2 + 23 * whole * (1 - 0.7 * wide);
      const turnAz = mix(A.az, B.az) - 0.3 * wide * whole + Math.sin(T * 0.13) * 0.02;
      const az = flip ? Math.PI - turnAz : turnAz,
        el = mix(A.el, B.el) - 0.05 * wide * whole;
      const d = Math.exp(mix(Math.log(A.d * (1 + (i ? 0.62 : 0.4) * wide)), Math.log(B.d * (1 + (i === 5 ? 0.95 : 0.62) * wide))));
      camera.position.set(tgt.x + Math.cos(az) * Math.cos(el) * d, tgt.y + Math.sin(el) * d, tgt.z + Math.sin(az) * Math.cos(el) * d);
      camera.lookAt(tgt);
      camera.aspect = asp;
      camera.setViewOffset(w, h, (0.5 - cx) * w, (0.5 - cy) * h, w, h);
      camera.updateMatrixWorld();
      spray.material.uniforms.uPx.value = (renderer.getPixelRatio() * h) / 700;

      // the shadows are drawn round what is in view, finer in the close-ups
      const box = 14 + d * 0.42;
      sun.target.position.set(tgt.x, 0, 0);
      sun.position.set(tgt.x - 26, 52, 30);
      const sc = sun.shadow.camera;
      if (Math.abs(sc.right - box) > 0.5) {
        Object.assign(sc, { left: -box, right: box, top: box * 0.7, bottom: -box * 0.7, near: 5, far: 130 });
        sc.updateProjectionMatrix();
      }

      // plants grow round the spot looked at, a little toward the far side, where more of the land shows
      land.uC.value.set(tgt.x - Math.cos(az) * 5, tgt.z - Math.sin(az) * 5);
      haze.near = d * 1.3;
      haze.far = d * 1.3 + 420;
      stubble.visible = hay.visible = rigs[0].group.visible;
      renderer.render(scene, camera);
      for (const pin of pins) {
        p3.set(...PINS[pin.id]).project(camera);
        pin.x = (p3.x * 0.5 + 0.5) * w;
        pin.y = (0.5 - p3.y * 0.5) * h;
      }
      return pins;
    },
    dispose() {
      files.stop();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
      });
      tex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
