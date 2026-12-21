import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildAxion, buildCombine, buildTractorCart } from "@/components/farm/models";
import { models } from "./glb";

/*
 * The live farm behind the home hero. The land is built in Blender (scripts/hero-land.py): a terrain heightmap
 * with an escarpment on the horizon, the pivot circles and the farm road (hero-layout.json), date palms,
 * windbreak trees, scrub, the farm compound (sheds, grain silos, a water tower) and a low-poly centre-pivot kit
 * (hero-land.glb). Here it comes alive: wind runs through the grass and the crops, clouds drift and their shadows
 * slide over the fields, flocks of birds wheel overhead, the pivots walk round their circles spraying, a combine
 * harvests the wheat with its grain cart alongside, and a tractor and trailer drive the farm road. In the hay field in
 * front, one tractor rakes the mown hay into windrows with a Liner while another bales them with a Quadrant, dropping
 * big square bales as it goes (the rake and baler are light copies made by scripts/hero-machines.py).
 * Units are metres; three.js axes (x right, y up, z toward the camera).
 */

/** horizon haze and zenith: a clear summer afternoon */
/** a hazy, sunlit sky: pale at the horizon, a soft blue overhead */
const SKY = 0xd9dcd4;
const ZENITH = 0x9fb6c6;

export type FarmAnchor = { id: string; pos: THREE.Vector3; label?: [number, number] };

type Layout = {
  fields: [number, number, number, number][];
  road: [number, number][];
  compound: [number, number];
  height: { n: number; x0: number; z0: number; size: number; offset: number; scale: number };
  place: Record<"euc" | "palm" | "scrub", [number, number, number, number, number][]>;
  hay: { c: [number, number]; a: number; h: [number, number] };
  /** the patchwork: a grid of rectangular fields squared to the hay field (cell 0,0); t = type per cell, -1 none */
  plots: { s: [number, number]; iu: [number, number]; iv: [number, number]; t: number[] };
  pond: [number, number, number];
  turbines: [number, number, number][];
};
/** patchwork field types */
const PLOUGHED = 0,
  WHEAT = 1,
  STUBBLE = 2,
  PASTURE = 3;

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
  H_drop: { c: 0xd4572a, r: 0.6 },
  H_black: { c: 0x1d1e1f, r: 0.7 },
  H_sign: { c: 0xc8262a, r: 0.5 },
  H_post: { c: 0x8a7a62, r: 0.95 },
  H_steel: { c: 0x8d949a, m: 0.5, r: 0.5 },
  H_water: { c: 0x7e9ba3, m: 0.2, r: 0.06 },
  H_cow: { c: 0xffffff, r: 0.85 },
  H_turbine: { c: 0xeef0ee, r: 0.5 },
};

const SPAN = 46.4;
/** where the sprinkler heads hang along a span (the hose drops 0.16 m past its gooseneck) */
const DROPS = Array.from({ length: 15 }, (_, i) => 2.26 + i * 2.96);
const OVERHANG = 14;
/** the hay field's lanes: one windrow per rake width */
const LANES = 13;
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

/** breaks a smooth crown into lit and shaded leaf clumps (world-space noise, so instanced trees all differ) */
function leafy(mat: THREE.Material) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLw;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n#ifdef USE_INSTANCING\nvLw = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvLw = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vLw;\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float lf = vnoise(vLw.xy * 1.9 + vLw.z * 0.7) * 0.55 + vnoise(vLw.zy * 4.3 + vLw.x) * 0.45;
        diffuseColor.rgb *= 0.55 + 0.75 * smoothstep(0.25, 0.8, lf);`,
      );
  };
  mat.customProgramCacheKey = () => "leafy";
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

function groundMaterial(L: Layout, cut: { value: number }, hayS: { value: THREE.Vector4 }, arm: { value: number }) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.25 });
  const fields = L.fields.map(([x, z, r, t]) => new THREE.Vector4(x, z, r, t));
  const road = L.road.slice(0, -1).map((p, i) => new THREE.Vector4(p[0], p[1], L.road[i + 1][0], L.road[i + 1][1]));
  const P = L.plots,
    nu = P.iu[1] - P.iu[0] + 1,
    nv = P.iv[1] - P.iv[0] + 1;
  const plotTex = new THREE.DataTexture(new Uint8Array(P.t.map((t) => t + 1)), nv, nu, THREE.RedFormat, THREE.UnsignedByteType);
  plotTex.magFilter = plotTex.minFilter = THREE.NearestFilter;
  plotTex.needsUpdate = true;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uF: { value: fields },
      uRoad: { value: road },
      uTime: time,
      uDrift: drift,
      uCut: cut,
      uHay: { value: new THREE.Vector4(L.hay.c[0], L.hay.c[1], L.hay.a, 0) },
      uHayH: { value: new THREE.Vector2(L.hay.h[0], L.hay.h[1]) },
      uHayS: hayS,
      uArm: arm,
      uPlots: { value: plotTex },
      uPG: { value: new THREE.Vector4(P.s[0], P.s[1], P.iu[0], P.iv[0]) },
      uPN: { value: new THREE.Vector2(nu, nv) },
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
        uniform vec4 uHay; uniform vec2 uHayH; uniform vec4 uHayS; uniform float uArm;
        uniform sampler2D uPlots; uniform vec4 uPG; uniform vec2 uPN;
        float hash2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
        ${NOISE}
        float segd(vec2 p, vec4 s){ vec2 a = s.xy, b = s.zw, pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
        vec2 p = vWp.xz;
        float nA = vnoise(p * 0.004) * 0.6 + vnoise(p * 0.021) * 0.3 + vnoise(p * 0.13) * 0.1;
        // grassland between the circles, out to the hills
        vec3 col = mix(vec3(0.29, 0.35, 0.19), vec3(0.38, 0.43, 0.25), nA);
        col = mix(col, vec3(0.24, 0.30, 0.16), smoothstep(0.62, 0.9, vnoise(p * 0.05)) * 0.45);
        // grain: fine speckle that fades out where it gets smaller than a pixel
        float grainFade = 1.0 - smoothstep(0.25, 1.2, fwidth(p.x) * 2.7);
        float grain = (vnoise(p * 2.7) - 0.5) * grainFade;
        // the far ridge is wooded: a dark, lumpy canopy
        float ridge = smoothstep(-1150.0, -1450.0, p.y + (vnoise(p * 0.004) - 0.5) * 260.0);
        vec3 forest = mix(vec3(0.10, 0.13, 0.09), vec3(0.17, 0.21, 0.13), vnoise(p * 0.09) * 0.6 + vnoise(p * 0.4) * 0.4);
        col = mix(col, forest, ridge);
        // the grassy paddock round the yard where the camera lands
        float pd = length(p - vec2(-5.0, 18.0)) + (vnoise(p * 0.05) - 0.5) * 34.0;
        vec3 grass = mix(vec3(0.30, 0.42, 0.15), vec3(0.42, 0.50, 0.22), vnoise(p * 0.07));
        col = mix(col, grass, 1.0 - smoothstep(58.0, 86.0, pd));
        // the patchwork of fields, each with a grass verge round it
        {
          vec2 U = vec2(cos(uHay.z), sin(uHay.z)), V = vec2(-U.y, U.x);
          vec2 hd = p - uHay.xy;
          float fu = dot(hd, U) / uPG.x + 0.5, fv = dot(hd, V) / uPG.y + 0.5;
          vec2 ic = floor(vec2(fu, fv));
          vec2 tx = vec2((ic.y - uPG.w + 0.5) / uPN.y, (ic.x - uPG.z + 0.5) / uPN.x);
          if (tx.x > 0.0 && tx.x < 1.0 && tx.y > 0.0 && tx.y < 1.0) {
            float ty = floor(texture2D(uPlots, tx).r * 255.0 + 0.5) - 1.0;
            if (ty > -0.5) {
              float cu = (fract(fu) - 0.5) * uPG.x, cv = (fract(fv) - 0.5) * uPG.y;
              float e = min(uPG.x * 0.5 - abs(cu), uPG.y * 0.5 - abs(cv)) + (vnoise(p * 0.08) - 0.5) * 1.6;
              float inP = smoothstep(2.6, 3.6, e) * (1.0 - ridge);
              float hc = hash2(ic);
              float v = vnoise(p * 0.02 + ic * 3.1) * 0.65 + vnoise(p * 0.11) * 0.35;
              vec3 c;
              if (ty < ${PLOUGHED}.5) {
                c = mix(vec3(0.30, 0.23, 0.17), vec3(0.42, 0.33, 0.24), v);
                c *= 1.0 + grain * 0.6;
                float fwd = fwidth(cv) * 18.0;
                c *= 1.0 - 0.18 * (0.5 + 0.5 * cos(cv * 18.0)) * (1.0 - smoothstep(0.4, 1.4, fwd));
                c *= 0.95 + 0.05 * step(0.5, fract(cv / 6.0));
                c = mix(c, c * 0.86, 1.0 - smoothstep(8.0, 11.0, e));
              } else if (ty < ${WHEAT}.5) {
                c = mix(vec3(0.74, 0.63, 0.40), vec3(0.86, 0.76, 0.52), v);
                c *= 1.0 + grain * 0.5;
                float tm = mod(cv, 24.0);
                float tw = fwidth(cv) * 2.0;
                c *= 1.0 - 0.22 * (1.0 - smoothstep(0.25, 0.25 + tw, min(abs(tm - 1.0), abs(tm - 2.9))));
                c = mix(c, c * 1.06, 1.0 - smoothstep(9.0, 12.0, e));
                float wave = sin(dot(p, vec2(${(WIND.x * 0.06).toFixed(4)}, ${(-WIND.y * 0.06).toFixed(4)})) - uTime * 1.4 + vnoise(p * 0.01) * 6.0);
                c *= 1.0 + 0.07 * wave;
              } else if (ty < ${STUBBLE}.5) {
                c = mix(vec3(0.74, 0.64, 0.44), vec3(0.84, 0.74, 0.53), v);
                c *= 1.0 + grain * 0.3;
                c *= 0.92 + 0.08 * step(0.5, fract(cv / 9.0));
                c = mix(c, vec3(0.62, 0.62, 0.40), smoothstep(0.7, 0.9, vnoise(p * 0.04)) * 0.3);
              } else {
                c = mix(vec3(0.28, 0.35, 0.18), vec3(0.37, 0.43, 0.24), v);
                c *= 0.9 + 0.1 * vnoise(p * 0.6);
              }
              c *= 0.96 + 0.08 * hc;
              col = mix(col, c, inP);
            }
          }
        }
        // the pivot circles
        for (int i = 0; i < ${fields.length}; i++) {
          vec4 f = uF[i];
          float d = length(p - f.xy);
          float inF = 1.0 - smoothstep(f.z - 1.2, f.z + 1.2, d);
          if (inF <= 0.0) continue;
          float v = vnoise(p * 0.03 + f.xy);
          bool cutRing = (i == 1 && d > uCut);
          vec3 c;
          if (f.w < 0.5) {
            // a leafy crop in rings 0.76 m apart, the rows fading out where they get finer than a pixel
            c = mix(vec3(0.16, 0.30, 0.08), vec3(0.27, 0.43, 0.13), v);
            float fw = fwidth(d) * 8.27;
            c *= 1.0 - 0.3 * (0.5 + 0.5 * cos(d * 8.27)) * (1.0 - smoothstep(0.4, 1.6, fw));
          }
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
          // the hero pivot leaves a dark wet wake behind its arm
          if (i == 0) {
            float th = atan(-(p.y - f.y), p.x - f.x);
            float dth = mod(uArm - th, 6.2831853);
            c *= 1.0 - 0.3 * exp(-dth * 7.0) * smoothstep(8.0, 20.0, d);
          }
          col = mix(col, c, inF);
        }
        // the hay field: cut stubble in mower stripes; the swath still lying flat where the rake hasn't been yet
        {
          vec2 hd = p - uHay.xy;
          vec2 U = vec2(cos(uHay.z), sin(uHay.z)), V = vec2(-U.y, U.x);
          float lu = dot(hd, U), lv = dot(hd, V);
          float e = max(abs(lu) - uHayH.x, abs(lv) - uHayH.y);
          float inH = 1.0 - smoothstep(-0.35, 0.35, e + (vnoise(p * 0.35) - 0.5) * 1.2);
          if (inH > 0.0) {
            float sp = 2.0 * uHayH.y / ${LANES}.0;
            float li = floor((uHayH.y - lv) / sp);
            float dirL = mod(li, 2.0) < 0.5 ? 1.0 : -1.0;
            float nS = vnoise(vec2(lu * 0.07, lv * 2.5));
            vec3 c = mix(vec3(0.90, 0.79, 0.52), vec3(0.80, 0.67, 0.41), nS);
            c *= 0.94 + 0.06 * step(0.5, fract((uHayH.y - lv) / (sp * 0.5)));
            c *= 0.88 + 0.12 * vnoise(vec2(lu * 0.5, lv * 16.0));
            c = mix(c, vec3(0.66, 0.64, 0.38), smoothstep(0.66, 0.88, vnoise(p * 0.035)) * 0.25);
            bool sw = li > uHayS.x + 0.5 || (abs(li - uHayS.x) < 0.5 && uHayS.z < 0.5 && (lu - uHayS.y) * dirL > 0.0);
            if (sw && abs(lu) < uHayH.x - 4.0) {
              float clump = vnoise(vec2(lu * 0.45, lv * 2.4)) * 0.6 + vnoise(p * 1.7) * 0.4;
              c = mix(vec3(0.70, 0.61, 0.33), vec3(0.83, 0.72, 0.44), clump);
            }
            col = mix(col, c, inH);
          }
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
function buildBlades(L: Layout, h: (x: number, z: number) => number, n: number, inHay: (x: number, z: number, pad: number) => boolean) {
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
      float bend = (0.1 + 0.32 * gust + 0.06 * flutter) * hy * hy * bh;
      wp.xz += vec2(${WIND.x.toFixed(3)}, ${(-WIND.y).toFixed(3)}) * bend * 0.85;
      wp.y -= bend * 0.3;
      vec4 mvPosition = modelViewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  const mesh = new THREE.InstancedMesh(blade, mat, n);
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    p = new THREE.Vector3(),
    col = new THREE.Color(),
    e = new THREE.Euler();
  let k = 0;
  for (let tries = 0; tries < n * 6 && k < n; tries++) {
    const r = 0.6 + 90 * Math.pow(Math.random(), 1.7);
    const a = Math.random() * Math.PI * 2;
    const x = -2 + Math.cos(a) * r,
      z = 20 + Math.sin(a) * r;
    const paddock = Math.hypot(x + 5, z - 18) < 64 + (Math.random() - 0.5) * 22;
    if (!paddock || inHay(x, z, 1) || L.fields.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + 1)) continue;
    p.set(x, h(x, z), z);
    e.set((Math.random() - 0.5) * 0.35, Math.random() * Math.PI, (Math.random() - 0.5) * 0.35);
    q.setFromEuler(e);
    const far = Math.max(0, r - 25) / 60;
    s.set(1 + far, 0.1 + Math.random() * 0.2, 1 + far);
    col.setHSL(0.2 + Math.random() * 0.05, 0.38 + Math.random() * 0.15, 0.3 + Math.random() * 0.1);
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

/* ───────── the leafy crop under the hero pivot, in rings, nodding in the wind ───────── */
function buildCrop(L: Layout, h: (x: number, z: number) => number, n: number, from: THREE.Vector2) {
  const pos: number[] = [],
    col: number[] = [],
    fl: number[] = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + Math.random() * 0.5;
    const len = 0.2 + Math.random() * 0.12,
      w = 0.1 + Math.random() * 0.05,
      y0 = 0.14 + Math.random() * 0.26,
      up = 0.15 + Math.random() * 0.55;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const b = [dx * 0.03, y0, dz * 0.03];
    const tip = [b[0] + dx * len * Math.cos(up), y0 + len * Math.sin(up), b[2] + dz * len * Math.cos(up)];
    const mid = [(b[0] + tip[0]) / 2, (b[1] + tip[1]) / 2 + 0.02, (b[2] + tip[2]) / 2];
    const sx = -dz * w * 0.5,
      sz = dx * w * 0.5;
    const l = [mid[0] + sx, mid[1], mid[2] + sz],
      r = [mid[0] - sx, mid[1], mid[2] - sz];
    pos.push(...b, ...l, ...tip, ...b, ...tip, ...r);
    const c0 = 0.55,
      c1 = 0.95,
      c2 = 1.15;
    col.push(c0, c0, c0, c1, c1, c1, c2, c2, c2, c0, c0, c0, c2, c2, c2, c1, c1, c1);
    fl.push(0, 0.5, 1, 0, 1, 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("aFl", new THREE.Float32BufferAttribute(fl, 1));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime; attribute float aFl;").replace(
      "#include <project_vertex>",
      `vec4 wp = instanceMatrix * vec4(transformed, 1.0);
      vec3 rt = instanceMatrix[3].xyz;
      float gust = 0.5 + 0.5 * sin(dot(rt.xz, vec2(${(WIND.x * 0.09).toFixed(4)}, ${(-WIND.y * 0.09).toFixed(4)})) - uTime * 1.7);
      float nod = (0.03 + 0.07 * gust * gust) * aFl + 0.025 * aFl * sin(uTime * 4.1 + rt.x * 3.1 + rt.z * 2.3);
      wp.xz += vec2(${WIND.x.toFixed(3)}, ${(-WIND.y).toFixed(3)}) * nod;
      wp.y -= nod * 0.3;
      vec4 mvPosition = modelViewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const [fx, fz, fr] = L.fields[0];
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    p = new THREE.Vector3(),
    c = new THREE.Color(),
    up = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (let tries = 0; tries < n * 8 && k < n; tries++) {
    // spread out from the camera's opening spot, thinning with distance
    const dist = 2 + 150 * Math.pow(Math.random(), 1.7);
    const bearing = -0.9 + Math.random() * 2.3;
    let x = from.x + Math.sin(bearing) * dist,
      z = from.y - Math.cos(bearing) * dist;
    const d = Math.hypot(x - fx, z - fz);
    if (d > fr - 1.5 || d < 10) continue;
    // onto the nearest row ring
    const rr = Math.round(d / 0.76) * 0.76 + (Math.random() - 0.5) * 0.06;
    x = fx + ((x - fx) / d) * rr;
    z = fz + ((z - fz) / d) * rr;
    p.set(x, h(x, z), z);
    q.setFromAxisAngle(up, Math.random() * Math.PI * 2);
    const far = Math.max(0, dist - 30) / 45;
    s.set(1.05 + far * 0.7, 0.9 + Math.random() * 0.35 + far * 0.2, 1.05 + far * 0.7);
    m.compose(p, q, s);
    mesh.setMatrixAt(k, m);
    c.setHSL(0.25 + Math.random() * 0.04, 0.55 + Math.random() * 0.15, 0.2 + Math.random() * 0.07);
    mesh.setColorAt(k, c);
    k++;
  }
  mesh.count = k;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/* ───────── the hay field: windrows, the straw sticking out of them, and the bales ───────── */
type Hay = ReturnType<typeof hayFrame>;
function hayFrame(L: Layout) {
  const [cx, cz] = L.hay.c;
  const U = new THREE.Vector2(Math.cos(L.hay.a), Math.sin(L.hay.a));
  const V = new THREE.Vector2(-U.y, U.x);
  const [h0, h1] = L.hay.h;
  const sp = (2 * h1) / LANES;
  // the lanes stop short of the edge, leaving a headland wide enough to turn on
  const end = h0 - 13.5;
  return {
    U,
    V,
    sp,
    end,
    /** lane i: 0 nearest the camera; its centre line and its working direction (+1 along U, -1 back) */
    lv: (i: number) => h1 - sp * (i + 0.5),
    dir: (i: number) => (i % 2 ? -1 : 1),
    world: (lu: number, lv: number, out: THREE.Vector3) => out.set(cx + lu * U.x + lv * V.x, 0, cz + lu * U.y + lv * V.y),
    inHay: (x: number, z: number, pad: number) => {
      const dx = x - cx,
        dz = z - cz;
      return Math.abs(dx * U.x + dz * U.y) < h0 + pad && Math.abs(dx * V.x + dz * V.y) < h1 + pad;
    },
  };
}
/** a windrow's own wander and height, the same for its mesh and for the loose straw */
const wob = (i: number, lu: number) => 0.22 * Math.sin(lu * 0.11 + i * 1.7) + 0.1 * Math.sin(lu * 0.37 + i * 4.1);
const ridge = (i: number, lu: number) => 0.36 + 0.06 * Math.sin(lu * 0.23 + i * 2.3) + 0.04 * Math.sin(lu * 0.9 + i);
const RW = 0.7;

function buildWindrows(H: Hay, h: (x: number, z: number) => number, range: { value: THREE.Vector2[] }, small: boolean) {
  const STEP = 0.5,
    ACROSS = 9;
  const pos: number[] = [],
    col: number[] = [],
    lane: number[] = [],
    luA: number[] = [],
    sA: number[] = [],
    idx: number[] = [];
  const w = new THREE.Vector3();
  for (let i = 0; i < LANES; i++) {
    const n = Math.round((2 * H.end) / STEP);
    const base = pos.length / 3;
    for (let a = 0; a <= n; a++) {
      const lu = -H.end + a * STEP;
      const wb = wob(i, lu),
        rg = ridge(i, lu);
      for (let b = 0; b < ACROSS; b++) {
        const s = (b / (ACROSS - 1)) * 2 - 1;
        const lump = 1 + 0.18 * Math.sin(lu * 2.3 + b * 1.9 + i) * Math.sin(lu * 0.7 + b);
        const y = rg * Math.pow(Math.max(0, 1 - s * s), 0.65) * lump;
        H.world(lu, H.lv(i) + wb + s * RW * (1 + 0.15 * Math.sin(lu * 0.5 + i)), w);
        pos.push(w.x, h(w.x, w.z) + y - 0.03, w.z);
        const k = 0.82 + 0.22 * Math.random();
        col.push(0.86 * k, 0.76 * k, 0.5 * k);
        lane.push(i);
        luA.push(lu);
        sA.push(s);
      }
    }
    for (let a = 0; a < n; a++)
      for (let b = 0; b < ACROSS - 1; b++) {
        const p0 = base + a * ACROSS + b,
          p1 = p0 + ACROSS;
        idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1);
      }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("aLane", new THREE.Float32BufferAttribute(lane, 1));
  geo.setAttribute("aLu", new THREE.Float32BufferAttribute(luA, 1));
  geo.setAttribute("aS", new THREE.Float32BufferAttribute(sA, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.3 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRange = range;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\nuniform vec2 uRange[${LANES}]; attribute float aLane; attribute float aLu; attribute float aS; varying vec2 vHay;`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec2 rg = uRange[int(aLane + 0.5)];
        float taper = smoothstep(rg.x, rg.x + 1.2, aLu) * (1.0 - smoothstep(rg.y - 1.2, rg.y, aLu));
        transformed.y -= (1.0 - taper) * 0.5;
        vHay = vec2(aLu, aS);`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vHay;\n${NOISE}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float st = vnoise(vec2(vHay.x * 2.2, vHay.y * 9.0)) * 0.6 + vnoise(vec2(vHay.x * 9.0, vHay.y * 30.0)) * 0.4;
        diffuseColor.rgb *= 0.72 + 0.5 * st;
        diffuseColor.rgb *= 0.8 + 0.2 * (1.0 - abs(vHay.y));`,
      );
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = !small;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** loose stalks poking out of the windrows, so they read as hay and not as tubes */
function buildStraw(H: Hay, h: (x: number, z: number) => number, range: { value: THREE.Vector2[] }, n: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.012, 0, 0, 0.012, 0, 0, 0, 1, 0, 0.012, 0, 0, -0.012, 0, 0, 0, 1, 0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  const lane = new Float32Array(n),
    luA = new Float32Array(n);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uRange = range;
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\nuniform vec2 uRange[${LANES}]; uniform float uTime; attribute float aLane; attribute float aLu;`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec2 rg = uRange[int(aLane + 0.5)];
        float taper = step(rg.x + 0.6, aLu) * step(aLu, rg.y - 0.6);
        transformed *= taper;
        transformed.x += position.y * 0.05 * sin(uTime * 3.0 + aLu * 2.0);`,
      );
  };
  const mesh = new THREE.InstancedMesh(g, mat, n);
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    s = new THREE.Vector3(),
    w = new THREE.Vector3(),
    c = new THREE.Color();
  for (let k = 0; k < n; k++) {
    const i = (Math.random() * LANES) | 0;
    const lu = -H.end + Math.random() * 2 * H.end;
    const sAc = (Math.random() * 2 - 1) * 0.95;
    const y = ridge(i, lu) * Math.pow(1 - sAc * sAc, 0.65);
    H.world(lu, H.lv(i) + wob(i, lu) + sAc * RW, w);
    w.y = h(w.x, w.z) + y - 0.06;
    e.set((Math.random() - 0.5) * 2.4, Math.random() * Math.PI, (Math.random() - 0.5) * 2.4);
    q.setFromEuler(e);
    s.set(1, 0.18 + Math.random() * 0.25, 1);
    m.compose(w, q, s);
    mesh.setMatrixAt(k, m);
    c.setRGB(0.78 + Math.random() * 0.15, 0.68 + Math.random() * 0.13, 0.42 + Math.random() * 0.12);
    mesh.setColorAt(k, c);
    lane[k] = i;
    luA[k] = lu;
  }
  g.setAttribute("aLane", new THREE.InstancedBufferAttribute(lane, 1));
  g.setAttribute("aLu", new THREE.InstancedBufferAttribute(luA, 1));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
}

/** the patchwork's cattle (grazing in loose herds) and round bales (lying in rows on the stubble) */
function dotFields(L: Layout, h: (x: number, z: number) => number, cowProto: THREE.Mesh | undefined, baleTex: THREE.Texture, small: boolean) {
  const P = L.plots,
    nv = P.iv[1] - P.iv[0] + 1;
  const a = L.hay.a,
    U = [Math.cos(a), Math.sin(a)],
    V = [-U[1], U[0]];
  const at = (iu: number, iv: number, cu: number, cv: number) => {
    const u = iu * P.s[0] + cu,
      v = iv * P.s[1] + cv;
    return [L.hay.c[0] + u * U[0] + v * V[0], L.hay.c[1] + u * U[1] + v * V[1]];
  };
  const cows: THREE.Matrix4[] = [],
    cowCol: THREE.Color[] = [],
    rolls: THREE.Matrix4[] = [];
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    pos = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1),
    up = new THREE.Vector3(0, 1, 0),
    e = new THREE.Euler();
  const hues = [0x5a3a26, 0x7a5236, 0x2a2624, 0xe8e2d6, 0x8c6a48];
  const reach = small ? 700 : 1100;
  P.t.forEach((t, i) => {
    const iu = P.iu[0] + Math.floor(i / nv),
      iv = P.iv[0] + (i % nv);
    const [cx, cz] = at(iu, iv, 0, 0);
    if (Math.hypot(cx + 20, cz + 250) > reach) return;
    if (t === PASTURE || t === 4) {
      for (let herd = 0; herd < 2; herd++) {
        const hu = (Math.random() - 0.5) * P.s[0] * 0.6,
          hv = (Math.random() - 0.5) * P.s[1] * 0.6;
        const n = 4 + Math.floor(Math.random() * 7);
        for (let k = 0; k < n; k++) {
          const [x, z] = at(iu, iv, hu + (Math.random() - 0.5) * 26, hv + (Math.random() - 0.5) * 20);
          if (t === 4 && Math.hypot(x - L.pond[0], z - L.pond[1]) < L.pond[2] * 1.5) continue;
          pos.set(x, h(x, z), z);
          q.setFromAxisAngle(up, Math.random() * Math.PI * 2);
          cows.push(new THREE.Matrix4().compose(pos, q, one));
          cowCol.push(new THREE.Color(hues[Math.floor(Math.random() * hues.length)]));
        }
      }
    } else if (t === STUBBLE) {
      // the baler's rows: bales every so often along a few lines down the field
      const rows = 3 + Math.floor(Math.random() * 3);
      for (let r = 0; r < rows; r++) {
        const cv = -P.s[1] * 0.4 + (r + 0.5) * ((P.s[1] * 0.8) / rows);
        for (let cu = -P.s[0] * 0.42; cu < P.s[0] * 0.42; cu += 14 + Math.random() * 16) {
          if (Math.random() < 0.3) continue;
          const [x, z] = at(iu, iv, cu, cv + (Math.random() - 0.5) * 3);
          pos.set(x, h(x, z) + 0.78, z);
          e.set(0, -Math.atan2(U[1], U[0]) + Math.PI / 2 + (Math.random() - 0.5) * 0.5, Math.PI / 2, "YXZ");
          q.setFromEuler(e);
          rolls.push(new THREE.Matrix4().compose(pos, q, one));
        }
      }
    }
  });
  const out: THREE.Object3D[] = [];
  if (cowProto && cows.length) {
    const herd = new THREE.InstancedMesh(cowProto.geometry, cowProto.material, cows.length);
    cows.forEach((mm, i) => {
      herd.setMatrixAt(i, mm);
      herd.setColorAt(i, cowCol[i]);
    });
    herd.castShadow = herd.receiveShadow = true;
    out.push(herd);
  }
  if (rolls.length) {
    const side = new THREE.MeshStandardMaterial({ map: baleTex, roughness: 0.95, envMapIntensity: 0.3 });
    const end = new THREE.MeshStandardMaterial({ color: 0xcdb47a, roughness: 1 });
    const g = new THREE.CylinderGeometry(0.8, 0.8, 1.2, 18, 1);
    const roll = new THREE.InstancedMesh(g, [side, end, end], rolls.length);
    rolls.forEach((mm, i) => roll.setMatrixAt(i, mm));
    roll.castShadow = roll.receiveShadow = true;
    out.push(roll);
  }
  m.identity();
  return out;
}
/** where the extra products stand by the yard (x, z, turn) */
const ALFALFA = { x: -5.0, z: 13.4, r: 0.25 };
const SULPHUR = { x: 0.9, z: 15.6, r: -0.2 };
const GRAB = { x: 9.0, z: 7.0, r: -0.9 };
/** the stack of bales by the yard: offsets (along, up, across) from its spot, and a small turn each */
const YARD = { x: 6.5, z: -0.8, r: -0.4 };
const YARD_BALES: [number, number, number, number][] = [
  [0, 0, -1.25, 0.02],
  [0.1, 0, 0, -0.03],
  [-0.05, 0, 1.25, 0.04],
  [0.05, 0.9, -0.62, -0.05],
  [-0.1, 0.9, 0.62, 0.03],
];
/** a big square bale: rounded edges and slightly bulging sides, as pressed straw is */
function baleGeometry() {
  const g = new RoundedBoxGeometry(2.4, 0.9, 1.2, 3, 0.12);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const bulge = 1 - (y / 0.45) ** 2;
    const n = Math.sin(x * 5.1 + z * 3.7) * Math.sin(y * 7.3 + x * 2.1);
    p.setXYZ(i, x * (1 + 0.012 * n), y + (Math.abs(y) > 0.4 ? 0.015 * n : 0), z * (1 + 0.05 * bulge + 0.015 * n));
  }
  g.computeVertexNormals();
  return g;
}
/** straw with the twine running round it, for the bale faces */
function baleTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#d3bb7c";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const y = Math.random() * 256,
      x = Math.random() * 256,
      l = 20 + Math.random() * 70;
    const t = Math.random();
    g.strokeStyle = t < 0.5 ? `rgba(242,226,170,${0.25 + Math.random() * 0.3})` : `rgba(150,128,70,${0.15 + Math.random() * 0.22})`;
    g.lineWidth = 0.6 + Math.random() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l, y + (Math.random() - 0.5) * 6);
    g.stroke();
  }
  // flakes: the faint seams between the pressed slices
  for (let x = 0; x < 256; x += 18 + Math.random() * 10) {
    g.fillStyle = "rgba(110,90,50,0.18)";
    g.fillRect(x, 0, 1.5, 256);
  }
  for (let k = 1; k < 6; k++) {
    g.fillStyle = "rgba(205,190,150,0.55)";
    g.fillRect(0, (k / 6) * 256 - 1.5, 256, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ───────── water: sprinkler umbrellas and the mist under the span ───────── */
const px = { value: 1 },
  pscale = { value: 800 },
  glow = { value: 0.5 };
function sprayPoints(nozzles: [number, number, number][], per: number) {
  const N = nozzles.length * per;
  const p = new Float32Array(N * 3),
    seed = new Float32Array(N * 3);
  let k = 0;
  for (const [x, y, z] of nozzles)
    for (let i = 0; i < per; i++, k++) {
      p.set([x, y, z], k * 3);
      seed.set([Math.random(), Math.random(), Math.random()], k * 3);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: time, uScale: pscale, uGlow: glow },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime; uniform float uScale;
      varying float vA;
      void main(){
        float T = 0.6;
        float life = fract(uTime * 1.5 + aSeed.x);
        float tl = life * T;
        // the spinner plate throws a full ring of droplets that droops onto the crop
        float ang = aSeed.y * 6.2831853 + uTime * 7.0;
        float vh = 2.4 + 2.4 * aSeed.z;
        float vy = 0.25 + 0.6 * fract(aSeed.z * 7.13);
        vec3 p = position;
        float r = vh * tl * (1.0 - 0.35 * tl / T);
        p.x += cos(ang) * r;
        p.z += sin(ang) * r;
        p.y += vy * tl - 4.9 * tl * tl;
        vA = smoothstep(0.0, 0.05, life) * (1.0 - smoothstep(0.65, 1.0, life));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float sz = (0.06 + 0.05 * aSeed.z) * uScale / -mv.z;
        gl_PointSize = max(sz, 1.2);
        vA *= min(1.0, sz / 1.2);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGlow; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vec3(0.86, 0.93, 1.0) * (0.75 + uGlow), vA * (1.0 - d * 2.0) * 0.9);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}
function mistPoints(spots: [number, number, number][]) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(spots.flat(), 3));
  geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(spots.map(() => Math.random()), 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: time, uScale: pscale, uGlow: glow },
    vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; uniform float uScale; varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * 0.7 + aSeed * 20.0) * 0.6;
        p.y += 0.25 * sin(uTime * 0.5 + aSeed * 9.0);
        vA = 0.55 + 0.45 * sin(uTime * 0.9 + aSeed * 31.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(600.0, (4.5 + 2.0 * aSeed) * uScale / -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGlow; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = pow(1.0 - d * 2.0, 2.0);
        gl_FragColor = vec4(vec3(0.93, 0.96, 1.0), a * vA * (0.13 + 0.12 * uGlow));
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}
/** a machine pair working up and down the hay lanes: where it is after t seconds, starting in lane `start` */
const LANE_V = 2.8,
  TURN_V = 1.9,
  TURN_R = 6;
/**
 * The headland turn into the next lane, as tractors with long implements do it (a "bulb" turn): swing out away from
 * the next lane, round in one wide arc, and back in. a runs along the lane, b across toward the next lane.
 */
type TurnPt = { a: number; b: number; h: number; s: number };
const turns = new Map<number, TurnPt[]>();
function bulbTurn(d: number) {
  const hit = turns.get(d);
  if (hit) return hit;
  const al = Math.acos(Math.min(1, (d / 2 + TURN_R) / (2 * TURN_R)));
  const pts: TurnPt[] = [{ a: 0, b: 0, h: 0, s: 0 }];
  let a = 0,
    b = 0,
    h = 0,
    s = 0;
  for (const [k, len] of [
    [-1, TURN_R * al],
    [1, TURN_R * (Math.PI + 2 * al)],
    [-1, TURN_R * al],
  ]) {
    const n = Math.ceil(len / 0.1),
      st = len / n;
    for (let i = 0; i < n; i++) {
      h += (k * st) / TURN_R;
      a += Math.cos(h) * st;
      b += Math.sin(h) * st;
      s += st;
      pts.push({ a, b, h, s });
    }
  }
  turns.set(d, pts);
  return pts;
}
function lanePose(H: Hay, start: number, t: number) {
  const turn = bulbTurn(H.sp);
  const turnLen = turn[turn.length - 1].s;
  const laneT = (2 * H.end) / LANE_V,
    turnT = turnLen / TURN_V,
    cyc = laneT + turnT;
  const n = Math.floor(t / cyc),
    ph = t - n * cyc;
  const lane = start + n,
    dir = H.dir(lane);
  const dist = n * (2 * H.end + turnLen) + (ph < laneT ? ph * LANE_V : 2 * H.end + (ph - laneT) * TURN_V);
  if (ph < laneT) return { lane, turning: false, lu: -dir * H.end + dir * LANE_V * ph, lv: H.lv(lane), hu: dir, hv: 0, dist, v: LANE_V };
  const sT = (ph - laneT) * TURN_V;
  let lo = 0,
    hi = turn.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (turn[mid].s < sT) lo = mid;
    else hi = mid;
  }
  const q = turn[hi];
  return { lane, turning: true, lu: dir * H.end + dir * q.a, lv: H.lv(lane) - q.b, hu: dir * Math.cos(q.h), hv: -Math.sin(q.h), dist, v: TURN_V };
}

/* ───────── pivots that follow the ground ───────── */
type PivotRig = { cx: number; cz: number; ch: number; arm: THREE.Group; spans: THREE.Group[]; a0: number; w: number };

/* ───────── scene ───────── */
export function mountFarm(canvas: HTMLCanvasElement) {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 320, 4600);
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
      uniforms: { uH: { value: new THREE.Color(SKY) }, uZ: { value: new THREE.Color(ZENITH) }, uS: { value: new THREE.Vector3(-0.62 * Math.cos(0.1), Math.sin(0.1), -0.78 * Math.cos(0.1)).normalize() } },
      vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 uH; uniform vec3 uZ; uniform vec3 uS; varying vec3 vD; void main(){ float t = pow(smoothstep(0.0, 0.5, vD.y), 0.8); vec3 c = mix(uH, uZ, t); float g = max(dot(normalize(vD), uS), 0.0); c += vec3(1.0, 0.9, 0.72) * (pow(g, 5.0) * 0.32 + pow(g, 60.0) * 0.6 + pow(g, 900.0) * 2.0); gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`,
    }),
  );
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  scene.add(new THREE.HemisphereLight(0xdfe3e0, 0x6f6450, 1.0));
  // a low, warm sun ahead and to the left: the haze glows, shadows run toward the camera, the spray is lit from behind
  const sun = new THREE.DirectionalLight(0xffe0b0, 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  sun.shadow.radius = 3;
  const SB = small ? 70 : 100;
  Object.assign(sun.shadow.camera, { left: -SB, right: SB, top: SB, bottom: -SB, near: 1, far: 1600 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // the sun the eye sees sits low over the far ridge, ahead and a little left; the light falls a bit higher so the land still reads
  const SUNVIS = new THREE.Vector3(-0.62 * Math.cos(0.1), Math.sin(0.1), -0.78 * Math.cos(0.1)).normalize();
  const SUN = new THREE.Vector3(-0.62 * Math.cos(0.38), Math.sin(0.38), -0.78 * Math.cos(0.38)).setLength(700);

  const clouds = buildClouds();
  // a clear, hazy sky as in the opening view: the clouds stay off
  clouds.group.visible = false;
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
  const hayS = { value: new THREE.Vector4(99, 0, 0, 0) };
  const armU = { value: 0 };
  const range = { value: Array.from({ length: LANES }, () => new THREE.Vector2(1, -1)) };
  let H: Hay | null = null;
  let bales: THREE.InstancedMesh | null = null;
  // the hay crew: a tractor with the Liner rake, and a tractor with the Quadrant baler
  const rake = buildAxion(),
    baler = buildAxion();
  const rakeRig = new THREE.Group(),
    balerRig = new THREE.Group(),
    rakeImp = new THREE.Group(),
    balerImp = new THREE.Group();
  rakeRig.add(rake.group);
  balerRig.add(baler.group);
  scene.add(rakeRig, balerRig, rakeImp, balerImp);
  let rotors: THREE.Object3D[] = [];
  let pickup: THREE.Object3D | null = null;
  let qWheels: THREE.Object3D[] = [];

  const files = models();
  const tractor = buildAxion();
  tractor.group.rotation.y = -0.55;
  const roadRig = buildTractorCart();
  const combine = buildCombine();
  const grainCart = buildTractorCart();
  scene.add(tractor.group, roadRig.group, combine.group, grainCart.group);

  // the road the tractor drives: cumulative lengths of its first three legs
  let roadLen: number[] = [];
  let roadEnd = 1;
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
        if (m.name === "H_leaf") {
          sway(m, 0.012, 6);
          leafy(m);
        }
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

      const hay = hayFrame(layout);
      H = hay;
      const ground = new THREE.Mesh(groundGeometry(-2, 20, h), groundMaterial(layout, cut, hayS, armU));
      ground.receiveShadow = true;
      scene.add(ground);
      scene.add(buildBlades(layout, h, small ? 60000 : 160000, hay.inHay));
      scene.add(buildCrop(layout, h, small ? 30000 : 90000, new THREE.Vector2(PREF.x, PREF.z)));
      scene.add(buildWindrows(hay, h, range, small));
      scene.add(buildStraw(hay, h, range, small ? 12000 : 40000));

      // big square bales, four to a lane, dropped as the baler passes
      const baleTex = baleTexture();
      bales = new THREE.InstancedMesh(baleGeometry(), new THREE.MeshStandardMaterial({ map: baleTex, roughness: 0.95, envMapIntensity: 0.3 }), LANES * 4 + 24 + YARD_BALES.length);
      // the yard's bales, set back a little from the camera, in the same straw as the field's
      YARD_BALES.forEach(([x, y, z, turn], i) => {
        const yy = h(YARD.x, YARD.z) + 0.45 + y;
        hw.w.set(YARD.x + x * Math.cos(YARD.r) + z * Math.sin(YARD.r), yy, YARD.z - x * Math.sin(YARD.r) + z * Math.cos(YARD.r));
        hw.q.setFromAxisAngle(hw.up, YARD.r + turn);
        hw.s.set(1, 1, 1);
        hw.m.compose(hw.w, hw.q, hw.s);
        bales!.setMatrixAt(LANES * 4 + 24 + i, hw.m);
      });
      bales.castShadow = bales.receiveShadow = true;
      bales.frustumCulled = false;
      scene.add(bales);
      // the rake and baler (light copies), hitched behind their tractors
      files.load("/models/hero-machines.glb", (part) => {
        const liner = part("Liner"),
          quad = part("Quadrant");
        // each hangs from its own hitch point (the group's origin), so it can swing behind the tractor in the turns
        liner.position.x = -3.26 - 0.05;
        quad.position.x = -4.11 + 0.05;
        rakeImp.add(liner);
        balerImp.add(quad);
        rotors = [part("Liner_RotorF"), part("Liner_RotorN")].filter(Boolean);
        pickup = part("Quadrant_Pickup") ?? null;
        qWheels = ["Quadrant_Wheel1F", "Quadrant_Wheel1N", "Quadrant_Wheel2F", "Quadrant_Wheel2N"].map((n) => part(n)).filter(Boolean);
        const b = part("Quadrant_Bale");
        if (b) b.visible = false;
      });

      const land = gltf.scene;
      look(land);
      // wind turbines along the wooded ridge, their rotors turning slowly
      const towerProto = land.getObjectByName("Turbine"),
        rotorProto = land.getObjectByName("TurbineRotor");
      if (towerProto && rotorProto)
        for (const [x, z, y] of layout.turbines) {
          const t = towerProto.clone();
          t.position.set(x, y, z);
          t.rotation.y = 0.45;
          const r = rotorProto.clone();
          r.position.set(0, 81.2, 3.7);
          r.rotation.z = Math.random() * 6;
          t.add(r);
          scene.add(t);
          turbineRotors.push(r);
        }
      // cattle on the pastures and round bales left on the stubble, out across the patchwork
      scene.add(...dotFields(layout, h, land.getObjectByName("Cow") as THREE.Mesh | undefined, baleTex, small));
      // scenery stands where Blender put it
      const scenery = land.getObjectByName("Scenery");
      if (scenery) {
        scenery.traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
        });
        scene.add(scenery);
      }
      // open grassland: no trees, palms or scrub (the layout still lists where they could stand)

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
        // the hero pivot waters: a ring of droplets under every head, mist hanging under the span, the end gun
        const wet = fi === 0;
        for (let i = 0; i < nSpans; i++) {
          const g = new THREE.Group();
          g.add(spanProto.clone());
          if (wet) {
            g.add(sprayPoints(DROPS.map((x) => [x, 1.48, 0] as [number, number, number]), small ? 140 : 340));
            g.add(mistPoints(Array.from({ length: 16 }, (_, j) => [1 + j * 2.9 + Math.random() * 1.5, 0.7 + Math.random() * 0.7, (Math.random() - 0.5) * 3] as [number, number, number])));
          }
          arm.add(g);
          spans.push(g);
        }
        const last = spans[spans.length - 1];
        const over = overProto.clone();
        over.position.x = SPAN;
        last.add(over);
        const sign = land.getObjectByName("PivotSign");
        if (sign) {
          const sg = sign.clone();
          sg.position.x = SPAN;
          last.add(sg);
        }
        if (wet) {
          last.add(sprayPoints([3, 6, 9, 12].map((x) => [SPAN + x + 0.16, 1.48, 0] as [number, number, number]), small ? 140 : 340));
        }
        root.traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true;
        });
        scene.add(root);
        // the hero pivot's last tower starts in the left of the opening view, near the edge of its circle
        let a0 = fi * 1.7;
        if (fi === 0) {
          let best = 1e9;
          const R0 = nSpans * SPAN;
          for (let a = 0; a < Math.PI * 2; a += 0.002) {
            const ex = cx + Math.cos(a) * R0,
              ez = cz - Math.sin(a) * R0;
            const bearing = Math.atan2(ex - PREF.x, -(ez - PREF.z));
            const dd = Math.hypot(ex - PREF.x, ez - PREF.z);
            const score = Math.abs(bearing + 0.06) * 100 + Math.abs(dd - 20) * 0.3;
            if (dd < 70 && score < best) {
              best = score;
              a0 = a;
            }
          }
        }
        // the hero pivot walks away from the camera at a real end-tower pace (about 4 m a minute)
        const w = fi === 1 ? 0 : fi === 0 ? -0.0004 : (fi % 2 ? -1 : 1) * 0.0011;
        pivots.push({ cx, cz, ch, arm, spans, a0, w });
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
        part("Bales").visible = false; // drawn with the field's bales instead
        props.add(set);
      });
      // more of the range by the yard: alfalfa seed and sulphur bentonite in sacks on pallets, a GrabPack bale grab
      const pallet = (x: number, z: number, turn: number) => {
        const g = new THREE.Group();
        const wood = new THREE.MeshStandardMaterial({ color: 0x9a7b55, roughness: 0.95 });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 1.0), wood);
        deck.position.y = 0.07;
        deck.castShadow = deck.receiveShadow = true;
        g.add(deck);
        g.position.set(x, h(x, z), z);
        g.rotation.y = turn;
        props.add(g);
        return g;
      };
      for (const [url, at] of [
        ["/models/alfalfa.glb", ALFALFA],
        ["/models/sulphur.glb", SULPHUR],
      ] as const)
        files.load(url, (_, sack) => {
          const g = pallet(at.x, at.z, at.r);
          for (let l = 0; l < 3; l++)
            for (let i = 0; i < 2; i++) {
              const c = sack.clone();
              // lying flat, two to a layer, each layer turned a little
              c.rotation.set(-Math.PI / 2, 0, (l % 2 ? 0.04 : -0.03) + i * 0.02);
              c.position.set(-0.28 + i * 0.56, 0.24 + l * 0.2, 0.4 - (l % 2) * 0.03);
              g.add(c);
            }
          // one stood up against the stack, its face to the camera
          const front = sack.clone();
          front.position.set(0.1, 0.14, 0.62);
          front.rotation.set(-0.12, 0.2, 0);
          g.add(front);
        });
      files.load("/models/grabpack.glb", (_, grab) => {
        grab.position.set(GRAB.x, h(GRAB.x, GRAB.z), GRAB.z);
        grab.rotation.y = GRAB.r;
        props.add(grab);
      });

      // a stack of 24 at the near corner of the hay field, with the bale wagon that built it
      const stack = hay.world(-hay.end - 5, -layout.hay.h[1] + 12, new THREE.Vector3());
      const bm = new THREE.Matrix4(),
        bq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -layout.hay.a + 0.05),
        bp = new THREE.Vector3(),
        one = new THREE.Vector3(1, 1, 1);
      const sy = h(stack.x, stack.z);
      for (let i = 0; i < 24; i++) {
        const lay = Math.floor(i / 8),
          j = i % 8;
        hay.world(-hay.end - 5 + (j % 2) * 2.45, -layout.hay.h[1] + 12 - Math.floor(j / 2) * 1.22, bp);
        bp.y = sy + 0.45 + lay * 0.9;
        bm.compose(bp, bq, one);
        bales.setMatrixAt(LANES * 4 + i, bm);
      }
      files.load("/models/autostack.glb", (_, set) => {
        const at = hay.world(-hay.end - 4, -layout.hay.h[1] - 5, new THREE.Vector3());
        wagonAt.set(at.x, 0, at.z);
        set.position.set(at.x, h(at.x, at.z), at.z);
        set.rotation.y = -layout.hay.a + 0.3;
        scene.add(set);
      });

      tractor.group.position.set(-7.2, h(-7.2, 2.5), 2.5);
      const R = layout.road;
      roadLen = [0];
      for (let i = 0; i < R.length - 1; i++) roadLen.push(roadLen[i] + Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]));
      // the tractor and trailer run from the yard gate to the bend beyond the hay field, then round again
      let best = 1e9;
      R.forEach(([x, z], i) => {
        const d = Math.hypot(x + 140, z + 140);
        if (d < best) {
          best = d;
          roadEnd = roadLen[i];
        }
      });
      loaded = true;
    })
    .catch(() => {});

  const anchors: FarmAnchor[] = [
    { id: "tractors", pos: new THREE.Vector3(-7.2, 3.6, 2.5), label: [0, 1.6] },
    { id: "irrigation", pos: new THREE.Vector3() },
    { id: "bales", pos: new THREE.Vector3(YARD.x, 1.6, YARD.z), label: [2.6, 0.8] },
    { id: "seeds", pos: new THREE.Vector3(-1.6, 1.15, 9.5), label: [0, 1.6] },
    { id: "parts", pos: new THREE.Vector3(3.4, 1.2, 12.2), label: [0, 1.4] },
    { id: "alfalfa", pos: new THREE.Vector3(ALFALFA.x, 1.0, ALFALFA.z), label: [0, 1.0] },
    { id: "sulphur", pos: new THREE.Vector3(SULPHUR.x, 1.0, SULPHUR.z), label: [0, 1.0] },
    { id: "grabpack", pos: new THREE.Vector3(GRAB.x, 3.2, GRAB.z), label: [0, 1.2] },
    { id: "baler", pos: new THREE.Vector3() },
    { id: "rake", pos: new THREE.Vector3() },
    { id: "autostack", pos: new THREE.Vector3() },
  ];

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 7000);
  // the sun beaming through the haze: a glow, a soft halo and faint rays laid over the picture round where the sun stands
  const glare = {
    scene: new THREE.Scene(),
    cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    u: { uSun: { value: new THREE.Vector2(0.3, 0.9) }, uAsp: { value: 1 }, uStr: { value: 1 }, uT: time },
  };
  glare.scene.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: glare.u,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `uniform vec2 uSun; uniform float uAsp; uniform float uStr; uniform float uT; varying vec2 vUv;
        void main(){
          vec2 d = (vUv - uSun) * vec2(uAsp, 1.0);
          float r = length(d);
          float a = atan(d.y, d.x);
          float core = exp(-r * r * 90.0) * 1.1;
          float halo = exp(-r * 3.6) * 0.26 + exp(-r * 10.0) * 0.3;
          float rays = pow(0.5 + 0.5 * sin(a * 13.0 + sin(a * 4.0 + uT * 0.07) * 2.5), 5.0) * exp(-r * 2.6) * 0.15;
          float wash = smoothstep(0.6, 1.0, vUv.y) * 0.12;
          vec3 c = vec3(1.0, 0.9, 0.74) * (core + halo + rays) + vec3(0.95, 0.93, 0.88) * wash;
          gl_FragColor = vec4(c * uStr, 1.0);
        }`,
      }),
    ),
  );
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
    while (i < R.length - 2 && s > roadLen[i + 1]) i++;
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

  const SUNDIR = SUN.clone().setY(0).normalize();
  const hw = { w: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
  const RAKE_AT = -1.28 - 3.26 - 0.35,
    BALE_AT = -1.28 - 4.11 - 0.25;
  const hayWork = (Hf: Hay, bm: THREE.InstancedMesh, t: number) => {
    // the baler starts one lane in (beside the pivot), the rake three lanes ahead of it; the job repeats every few minutes
    const tl = bulbTurn(Hf.sp);
    const laneT = (2 * Hf.end) / LANE_V + tl[tl.length - 1].s / TURN_V;
    const tt = (t + 26) % (laneT * (LANES - 4));
    const bp = lanePose(Hf, 1, tt),
      rp = lanePose(Hf, 4, tt);
    const place = (g: THREE.Object3D, ps: ReturnType<typeof lanePose>) => {
      Hf.world(ps.lu, ps.lv, hw.w);
      g.position.set(hw.w.x, h(hw.w.x, hw.w.z), hw.w.z);
      const dx = ps.hu * Hf.U.x + ps.hv * Hf.V.x,
        dz = ps.hu * Hf.U.y + ps.hv * Hf.V.y;
      g.rotation.y = Math.atan2(-dz, dx);
    };
    place(balerRig, bp);
    place(rakeRig, rp);
    // the rake and baler trail on their hitches: each points from where its tractor was a moment ago to the hitch
    const trail = (imp: THREE.Object3D, rig: THREE.Object3D, start: number, ps: ReturnType<typeof lanePose>, len: number) => {
      const back = lanePose(Hf, start, Math.max(0, tt - len / ps.v));
      const c = Math.cos(rig.rotation.y),
        sn = Math.sin(rig.rotation.y);
      const hx = rig.position.x - c * 1.6,
        hz = rig.position.z + sn * 1.6;
      Hf.world(back.lu, back.lv, hw.w);
      imp.position.set(hx, h(hx, hz), hz);
      imp.rotation.y = Math.atan2(-(hz - hw.w.z), hx - hw.w.x);
    };
    trail(rakeImp, rakeRig, 4, rp, 4.6);
    trail(balerImp, balerRig, 1, bp, 7.2);
    for (const w of rake.wheels) w.rotation.z = -rp.dist / 0.75;
    for (const w of baler.wheels) w.rotation.z = -bp.dist / 0.75;
    for (const w of qWheels) w.rotation.z = -bp.dist / 0.55;
    rotors.forEach((r, i) => (r.rotation.y = (i ? -1 : 1) * t * 4.5));
    if (pickup) pickup.rotation.z = -t * 6;
    // which stretch of each lane still has a windrow lying in it
    for (let i = 0; i < LANES; i++) {
      const r = range.value[i];
      const d = Hf.dir(i);
      if (i < bp.lane || (i === bp.lane && bp.turning) || i > rp.lane) r.set(1, -1);
      else if (i === bp.lane) {
        const pick = bp.lu + d * (BALE_AT + 2.15);
        if (d > 0) r.set(pick, Hf.end);
        else r.set(-Hf.end, pick);
      } else if (i === rp.lane && !rp.turning) {
        const at = rp.lu + d * RAKE_AT;
        if (d > 0) r.set(-Hf.end, at);
        else r.set(at, Hf.end);
      } else r.set(-Hf.end, Hf.end);
    }
    hayS.value.set(rp.lane, rp.lu + Hf.dir(rp.lane) * RAKE_AT, rp.turning ? 1 : 0, 0);
    // bales: every lane behind the baler has its four; the current lane only where the chute has passed
    const chute = bp.lu + Hf.dir(bp.lane) * (BALE_AT - 6.1);
    for (let i = 0; i < LANES; i++) {
      const d = Hf.dir(i);
      for (let j = 0; j < 4; j++) {
        const lu = -d * Hf.end + d * (14 + 30 * j);
        const show = i < bp.lane || (i === bp.lane && (bp.turning || (chute - lu) * d > 0));
        Hf.world(lu, Hf.lv(i) + Math.sin(i * 3.1 + j * 1.7) * 0.4, hw.w);
        hw.w.y = show ? h(hw.w.x, hw.w.z) + 0.44 : -50;
        hw.q.setFromAxisAngle(hw.up, -Math.atan2(Hf.U.y, Hf.U.x) + Math.sin(i + j * 2.3) * 0.08);
        hw.s.setScalar(show ? 1 : 0.001);
        hw.m.compose(hw.w, hw.q, hw.s);
        bm.setMatrixAt(i * 4 + j, hw.m);
      }
    }
    bm.instanceMatrix.needsUpdate = true;
  };
  /** where the old eye-level view stood: the hero pivot and the crop are set out around it */
  const PREF = new THREE.Vector3(42, 5.5, 12);
  const turbineRotors: THREE.Object3D[] = [];
  const wagonAt = new THREE.Vector3(1e5, 0, 1e5);
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  // the opening view: high over the farm, looking into a hazy sun across the patchwork to the yard and the hills
  const P0 = { pos: new THREE.Vector3(210, 110, 200), look: new THREE.Vector3(-80, -120, -400) };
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
    // on tall screens the opening view tilts up so the sun and the ridge stay in frame above the copy
    if (cw < ch) camLook.y += 95 * (1 - a);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    skyDome.position.copy(camPos);

    // the sun's shadows cover the stretch of land in front of the camera
    tmp.copy(camLook).sub(camPos).setY(0).normalize().multiplyScalar(45 + 330 * (1 - a)).add(camPos);
    const sb = SB + 420 * (1 - a);
    if (Math.abs(sun.shadow.camera.right - sb) > 0.5) {
      Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb });
      sun.shadow.camera.updateProjectionMatrix();
    }
    tmp.y = h(tmp.x, tmp.z);
    sun.target.position.copy(tmp);
    sun.position.copy(tmp).add(SUN);

    clouds.update(dt);
    birds.update(t);
    px.value = renderer.getPixelRatio();
    pscale.value = (ch * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    // the water glows when the camera looks toward the sun
    camera.getWorldDirection(tmp);
    glow.value = 0.25 + 0.75 * Math.pow(Math.max(0, tmp.x * SUNDIR.x + tmp.z * SUNDIR.z), 2);

    if (loaded && L) {
      // pivots walk round; each span hangs between towers that ride the ground
      for (const pv of pivots) {
        // scrolling walks the hero pivot on, so it stands in the background of the landed view
        const ang = pv.a0 + pv.w * t - (pv === pivots[0] ? smooth(0.4, 0.9, k) * 0.3 : 0);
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
        armU.value = ang;
        // the overhang's tip: the part of the pivot that reaches into the landed view
        const r = p0.spans.length * SPAN + OVERHANG - 2;
        const x = p0.cx + Math.cos(ang) * r,
          z = p0.cz - Math.sin(ang) * r;
        anchors[1].pos.set(x, h(x, z) + 3.6, z);
      }
      // tractor and trailer up the road to the yard, then back round
      const total = roadEnd;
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
      if (H && bales) hayWork(H, bales, t);
      // the machines working the hay field carry their own names
      balerImp.getWorldPosition(tmp);
      anchors[ANCHOR.baler].pos.set(tmp.x, 0, tmp.z);
      rakeImp.getWorldPosition(tmp);
      anchors[ANCHOR.rake].pos.set(tmp.x, 0, tmp.z);
      anchors[ANCHOR.autostack].pos.copy(wagonAt);
      const lift: Record<string, number> = { tractors: 3.6, bales: 1.6, grabpack: 3.2, baler: 3.4, rake: 2.2, autostack: 3.6, alfalfa: 1.0, sulphur: 1.0 };
      for (const an of anchors) if (an.id !== "irrigation") an.pos.y = h(an.pos.x, an.pos.z) + (lift[an.id] ?? 1.2);
    }
    files.blink(t);
    turbineRotors.forEach((r, i) => (r.rotation.z -= dt * (0.9 + 0.1 * i)));

    renderer.render(scene, camera);
    // where the sun stands on screen; the glare fades as the camera comes down to the yard
    tmp.copy(camera.position).addScaledVector(SUNVIS, 2000).project(camera);
    glare.u.uSun.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
    glare.u.uAsp.value = cw / ch;
    glare.u.uStr.value = (tmp.z < 1 ? 1 : 0) * (1 - 0.65 * a);
    renderer.autoClear = false;
    renderer.render(glare.scene, glare.cam);
    renderer.autoClear = true;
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

  const ANCHOR = Object.fromEntries(anchors.map((a, i) => [a.id, i])) as Record<string, number>;
  const dispose = () => {
    gone = true;
    for (const m of [tractor, roadRig, combine, grainCart, rake, baler]) m.dispose();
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
