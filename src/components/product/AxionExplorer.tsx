"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { buildAxion, v3 } from "@/components/farm/models";
import type { Locale } from "@/lib/i18n";

/*
 * Scroll-driven 3D explorer for the AXION 820, using the site's own AXION model.
 * The section is tall; its stage sticks to the screen while you scroll through five chapters:
 *   0 overview turntable · 1 engine (hood goes see-through, six glowing cylinders fire)
 *   2 HEXASHIFT (gear set spins under the cab) · 3 linkage (arms lift a 10 t block)
 *   4 cab (four suspension points pulse) · then it settles back to a slow turn.
 * Drag (or move the mouse) to tilt the view. Reduced motion / lite: a still, posed view.
 */
type Chapter = { key: string; title: { en: string; ar: string }; body: { en: string; ar: string }; stat: string; statLabel: { en: string; ar: string } };

const CHAPTERS: Chapter[] = [
  {
    key: "overview",
    title: { en: "Meet the AXION 820", ar: "تعرّف على AXION 820" },
    body: { en: "Scroll to look inside. Drag to turn it around.", ar: "مرّر لترى ما بداخله. اسحب لتدويره." },
    stat: "197",
    statLabel: { en: "hp maximum output", ar: "حصاناً أقصى قدرة" },
  },
  {
    key: "engine",
    title: { en: "6.8 litres, six cylinders", ar: "6.8 لتر، ست أسطوانات" },
    body: { en: "A DPS engine with a variable-geometry turbo: high torque at low revs, and up to 35 hp of extra boost released in six steps.", ar: "محرك DPS بشاحن توربيني متغيّر الهندسة: عزم عالٍ عند سرعات منخفضة، وحتى 35 حصاناً إضافية تُطلق على ست مراحل." },
    stat: "+35",
    statLabel: { en: "hp CPM boost", ar: "حصاناً قوة إضافية" },
  },
  {
    key: "gears",
    title: { en: "HEXASHIFT, at your fingertips", ar: "HEXASHIFT بين أصابعك" },
    body: { en: "Six powershift speeds across four ranges, shifted on the DRIVESTICK or fully automatic. No clutch between ranges.", ar: "ست سرعات تحت الحمل عبر أربع مجموعات، عبر DRIVESTICK أو تلقائياً بالكامل، دون قابض بين المجموعات." },
    stat: "24/24",
    statLabel: { en: "forward / reverse gears", ar: "سرعة أمامية / خلفية" },
  },
  {
    key: "linkage",
    title: { en: "Lifts like a 300 hp tractor", ar: "يرفع كجرار بقوة 300 حصان" },
    body: { en: "The rear linkage lifts up to 10 tonnes with draught, position and wheel-slip control. Up to 5.4 t more at the front.", ar: "ترفع الوصلة الخلفية حتى 10 أطنان مع تحكم بالسحب والموضع والانزلاق، وحتى 5.4 طن إضافية في الأمام." },
    stat: "10 t",
    statLabel: { en: "rear lift capacity", ar: "قدرة الرفع الخلفية" },
  },
  {
    key: "cab",
    title: { en: "A cab that floats", ar: "كابينة تطفو" },
    body: { en: "The only tractor in its class suspended at four points, plus a sprung front axle and an air seat. Long days, less strain.", ar: "الجرار الوحيد في فئته بكابينة معلّقة على أربع نقاط، مع محور أمامي مرن ومقعد هوائي. أيام طويلة بإرهاق أقل." },
    stat: "4",
    statLabel: { en: "point cab suspension", ar: "نقاط تعليق للكابينة" },
  },
];

// camera pose per chapter: where it sits and what it looks at (model faces +X, ~4.5 m long)
const POSES = [
  { pos: v3(8.6, 4.4, 9.6), tgt: v3(0, 1.4, 0) },
  { pos: v3(6.6, 3.6, 5.2), tgt: v3(0.8, 1.5, 0) },
  { pos: v3(1.4, 1.9, 6.4), tgt: v3(-0.6, 1.1, 0) },
  { pos: v3(-8.4, 3.6, 2.6), tgt: v3(-2.3, 1.0, 0) },
  { pos: v3(5.2, 7.6, 8.2), tgt: v3(-1.1, 2.2, 0) },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function AxionExplorer({ lang }: { lang: Locale }) {
  const wrap = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const el = holder.current!;
    const section = wrap.current!;
    const still = document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // no WebGL: the text chapters still read fine
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // studio backdrop inside the scene (not CSS), so ambient occlusion and anti-aliasing blend cleanly
    const bg = document.createElement("canvas");
    bg.width = 512;
    bg.height = 512;
    const bgx = bg.getContext("2d")!;
    const bgr = bgx.createRadialGradient(300, 310, 0, 300, 310, 420);
    bgr.addColorStop(0, "#5d6c35");
    bgr.addColorStop(0.55, "#323d1f");
    bgr.addColorStop(1, "#1a2011");
    bgx.fillStyle = bgr;
    bgx.fillRect(0, 0, 512, 512);
    const bgTex = new THREE.CanvasTexture(bg);
    bgTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = bgTex;
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
    // post-processing: ambient occlusion (soft contact shading in every gap and under every part), multisampled
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }));
    composer.addPass(new RenderPass(scene, camera));
    const gtao = new GTAOPass(scene, camera, 1, 1);
    gtao.blendIntensity = 1;
    gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 16 });
    composer.addPass(gtao);
    composer.addPass(new OutputPass());
    // studio reflections: a soft room environment lights and reflects off the paint and metal
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.add(new THREE.HemisphereLight(0xf4f1e6, 0x3a4320, 0.45));
    const key = new THREE.DirectionalLight(0xfff4e0, 2.6);
    key.position.set(6, 10, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(4096, 4096);
    key.shadow.radius = 4;
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
    key.shadow.bias = -0.0004;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc8e07a, 1.4);
    rim.position.set(-6, 4, -6);
    scene.add(rim);

    // floor: soft shadow catcher + two thin rings, like a turntable
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    for (const [r, o] of [
      [3.6, 0.35],
      [5.2, 0.18],
    ] as const) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.02, 128), new THREE.MeshBasicMaterial({ color: 0xd9e6a8, transparent: true, opacity: o }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.005;
      scene.add(ring);
    }

    const turntable = new THREE.Group();
    turntable.scale.setScalar(0.7); // model 30% smaller on screen
    scene.add(turntable);
    const axion = buildAxion();

    // surface texture: fine grain used as a bump map (paint orange-peel, rubber, cast metal) and to vary roughness
    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = grainCanvas.height = 256;
    const gx = grainCanvas.getContext("2d")!;
    const img = gx.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + Math.random() * 20;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    gx.putImageData(img, 0, 0);
    gx.filter = "blur(0.6px)";
    gx.drawImage(grainCanvas, 0, 0);
    const grain = new THREE.CanvasTexture(grainCanvas);
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(6, 6);

    // field dust: lower parts of the machine pick up dry soil, flecked and uneven (world-height based)
    const addDust = (mat: THREE.MeshPhysicalMaterial, amount: number) => {
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vDustP;")
          .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvDustP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vDustP;\nfloat dHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nfloat dNoise(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dHash(i), dHash(i + vec3(1,0,0)), f.x), mix(dHash(i + vec3(0,1,0)), dHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(dHash(i + vec3(0,0,1)), dHash(i + vec3(1,0,1)), f.x), mix(dHash(i + vec3(0,1,1)), dHash(i + vec3(1,1,1)), f.x), f.y), f.z); }")
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            float fleck = dNoise(vDustP * 40.0);
            float blot = dNoise(vDustP * 5.0) * 0.6 + dNoise(vDustP * 13.0) * 0.4;
            float low = 1.0 - smoothstep(0.05, 0.78, vDustP.y);
            float dust = clamp(low * (0.35 + 0.65 * blot) + (fleck - 0.5) * 0.15 * low, 0.0, 1.0) * ${amount.toFixed(2)};
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.44, 0.33), dust);`,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
            roughnessFactor = mix(roughnessFactor, 0.95, clamp((1.0 - smoothstep(0.05, 0.78, vDustP.y)) * ${amount.toFixed(2)}, 0.0, 1.0));`,
          );
      };
      mat.customProgramCacheKey = () => `dust-${amount}`;
    };

    // realism pass: swap the flat materials for physically based ones (same colours, same shapes)
    const upgraded = new Map<THREE.Material, THREE.Material>();
    const upgrade = (m: THREE.MeshStandardMaterial) => {
      if (upgraded.has(m)) return upgraded.get(m)!;
      const c = m.color.clone();
      const hsl = { h: 0, s: 0, l: 0 };
      c.getHSL(hsl);
      const isRubber = !!m.userData.rubber || (hsl.l < 0.09 && m.roughness > 0.7);
      const pm = new THREE.MeshPhysicalMaterial({
        color: c,
        map: m.map,
        emissive: m.emissive,
        emissiveIntensity: m.emissiveIntensity,
        transparent: m.transparent,
        opacity: m.opacity,
        alphaTest: m.alphaTest,
        side: m.side,
        envMapIntensity: 0.65,
      });
      if (m.transparent && m.opacity < 0.9) {
        // glass: glossy, slightly reflective
        Object.assign(pm, { roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 });
      } else if (m.metalness >= 0.5) {
        // steel and chrome keep their metal, a little sharper
        Object.assign(pm, { roughness: Math.max(0.18, m.roughness * 0.8), metalness: Math.min(1, m.metalness + 0.1) });
      } else if (isRubber) {
        // rubber: matte, no coat
        Object.assign(pm, { roughness: 0.92, metalness: 0, envMapIntensity: 0.4 });
      } else if (hsl.l < 0.12) {
        // black paint and plastics: satin with a light coat
        Object.assign(pm, { roughness: 0.42, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.25 });
      } else {
        // CLAAS lime, white roof, red rims: glossy clear-coated paint
        Object.assign(pm, { roughness: 0.38, metalness: 0.02, clearcoat: 0.55, clearcoatRoughness: 0.14, envMapIntensity: 0.32 });
        // the studio light lifts colours, so push the paint back to a deep CLAAS lime / signal red
        if (hsl.s > 0.3) pm.color.offsetHSL(0, 0.15, -0.04);
      }
      // texture: grain on every opaque surface, dust on everything near the ground
      if (!pm.transparent) {
        pm.bumpMap = m.bumpMap ?? grain; // keep raised sidewall lettering
        pm.roughnessMap = grain;
        if (m.bumpMap) pm.bumpScale = m.bumpScale;
        else if (m.metalness >= 0.5) pm.bumpScale = 0.6; // cast / brushed metal
        else if (isRubber) pm.bumpScale = 1.4; // rubber
        else pm.bumpScale = 0.25; // paint orange-peel
        addDust(pm, isRubber ? 0.22 : 0.12); // light: the photo shows a clean machine
      }
      upgraded.set(m, pm);
      return pm;
    };
    axion.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
      const mat = mesh.material;
      if (Array.isArray(mat)) mesh.material = mat.map((x) => ((x as THREE.MeshStandardMaterial).isMeshStandardMaterial ? upgrade(x as THREE.MeshStandardMaterial) : x));
      else if ((mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) mesh.material = upgrade(mat as THREE.MeshStandardMaterial);
    });

    // soft contact shadow right under the machine, so it sits on the floor
    const cs = document.createElement("canvas");
    cs.width = cs.height = 128;
    const cx = cs.getContext("2d")!;
    const grad = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    cx.fillStyle = grad;
    cx.fillRect(0, 0, 128, 128);
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cs), transparent: true, depthWrite: false }));
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.01;
    axion.group.position.set(-1.55, 0, 0); // centre the body on the turntable
    turntable.add(axion.group);
    turntable.add(contact);

    // the cab as one liftable piece: every body mesh above the hood line between the rear and the bonnet
    const cab = new THREE.Group();
    axion.group.add(cab);
    const box3 = new THREE.Box3();
    const ctr = new THREE.Vector3();
    [...axion.group.children].forEach((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m === (cab as unknown as THREE.Mesh)) return;
      m.updateMatrix(); // positions are only baked into .matrix at first render, so bake them now
      m.geometry.computeBoundingBox();
      box3.copy(m.geometry.boundingBox!).applyMatrix4(m.matrix).getCenter(ctr);
      if (ctr.y > 1.75 && ctr.x > -0.5 && ctr.x < 1.6) cab.attach(m);
    });

    // see-through hood: give the hood (the only extruded mesh) its own material we can fade
    let hood: THREE.Mesh | null = null;
    axion.group.traverse((o) => {
      const m = o as THREE.Mesh;
      // the hood is the extruded shape that reaches the nose (x ≈ 4); fenders are extruded too
      if (m.isMesh && m.geometry?.type === "ExtrudeGeometry") {
        m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox!.max.x > 3.5) hood = m;
      }
    });
    const hoodMat = hood ? ((hood as THREE.Mesh).material as THREE.MeshStandardMaterial).clone() : null;
    if (hood && hoodMat) {
      hoodMat.transparent = true;
      (hood as THREE.Mesh).material = hoodMat;
    }

    // exploded view: every component gets its own float-out direction (bonnet up, cab higher, wheels out, linkages fore/aft)
    type Part = { o: THREE.Object3D; base: THREE.Vector3; off: THREE.Vector3; ph: number; ch: number };
    const parts: Part[] = [];
    const wheelGroups = new Set(axion.wheels.map((w) => w.parent!));
    [...axion.group.children].forEach((o, n) => {
      let off: THREE.Vector3;
      let ch = 0; // chapter whose highlight explodes this part (0 = stays put)
      if (o === cab) {
        off = v3(0, 1.35, 0);
        ch = 4;
      }
      else if (wheelGroups.has(o)) {
        const z = o.position.z;
        off = v3(o.position.x < 1 ? -0.5 : 0.5, 0.12, Math.sign(z) * (Math.abs(z) > 1.4 ? 1.75 : 0.95));
      } else {
        const m = o as THREE.Mesh;
        if (!m.geometry) return;
        m.updateMatrix();
        m.geometry.computeBoundingBox();
        box3.copy(m.geometry.boundingBox!).applyMatrix4(m.matrix).getCenter(ctr);
        if (ctr.x > 3.7 && ctr.y < 1.2) {
          off = v3(1.0, -0.05, 0); // front linkage + weight
          ch = 3;
        }
        else if (ctr.x < -0.15) {
          off = v3(-1.1, 0, 0); // rear linkage
          ch = 3;
        }
        else if (Math.abs(ctr.z) > 0.85) off = v3(0, 0, 0); // fenders stay on the machine
        else if (ctr.y > 1.15 && ctr.x > 1.35) {
          off = v3(0.25, 1.5, 0); // bonnet with its trim
          ch = 1;
        }
        else off = v3(0, 0, 0); // everything else stays assembled
      }
      parts.push({ o, base: o.position.clone(), off, ph: n * 0.7, ch });
    });

    // x-ray parts, added in the model's own coordinates
    const glow = (c: number) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0 });
    const cylMat = glow(0xffb547);
    const cylinders: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 24), cylMat);
      c.position.set(1.7 + i * 0.28, 1.52, 0);
      axion.group.add(c);
      cylinders.push(c);
    }
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.42), glow(0x7aa83f));
    block.position.set(2.4, 1.22, 0);
    axion.group.add(block);

    const gearMat = glow(0xc6f35c);
    const gears: THREE.Mesh[] = [];
    const gearGeo = (r: number) => {
      const s = new THREE.Shape();
      const teeth = Math.round(r * 40);
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const rr = i % 2 ? r : r * 0.86;
        if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      const hole = new THREE.Path();
      hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true);
      s.holes.push(hole);
      return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
    };
    [
      [0.34, 0.75, 1.0],
      [0.22, 1.27, 1.06],
      [0.28, 1.68, 0.98],
    ].forEach(([r, x, y]) => {
      const g = new THREE.Mesh(gearGeo(r), gearMat);
      g.position.set(x, y, 0.72);
      axion.group.add(g);
      gears.push(g);
    });

    // rear lift arms + a 10 t block that rises with them
    const steel = new THREE.MeshStandardMaterial({ color: 0x3a3e41, roughness: 0.45, metalness: 0.6 });
    const arms = new THREE.Group();
    arms.position.set(-0.3, 0.9, 0);
    for (const s of [-1, 1]) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 0.07), steel);
      a.position.set(-0.36, 0, s * 0.38);
      arms.add(a);
    }
    const weight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 1.0), glow(0x7aa83f));
    weight.position.set(-0.8, -0.2, 0);
    arms.add(weight);
    axion.group.add(arms);
    const weightMat = weight.material as THREE.MeshStandardMaterial;

    // four cab suspension points
    const springMat = glow(0xc6f35c);
    const springs: THREE.Mesh[] = [];
    for (const x of [-0.2, 1.25])
      for (const z of [-0.6, 0.6]) {
        const sp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 10, 28), springMat);
        sp.rotation.x = Math.PI / 2;
        sp.position.set(x, 1.6, z);
        axion.group.add(sp);
        springs.push(sp);
      }

    // label anchors (world points re-projected each frame onto the HTML pins)
    const anchors = [v3(0.4, 3.3, 0), v3(2.6, 2.15, 0.5), v3(1.2, 1.15, 0.8), v3(-1.1, 1.2, 0.5), v3(0.5, 3.15, 0.6)];

    const size = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = w / h < 0.9 ? 46 : 34;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    // pointer tilt
    let tiltX = 0,
      tiltY = 0,
      dragX = 0;
    let dragging = false,
      lastX = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tiltX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      tiltY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (dragging) {
        dragX += (e.clientX - lastX) * 0.008;
        lastX = e.clientX;
      }
    };
    const onDown = (e: PointerEvent) => ((dragging = true), (lastX = e.clientX));
    const onUp = () => (dragging = false);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(section);

    const camPos = POSES[0].pos.clone(),
      camTgt = POSES[0].tgt.clone().multiplyScalar(0.7);
    const tmpP = new THREE.Vector3(),
      tmpT = new THREE.Vector3(),
      proj = new THREE.Vector3();
    const clock = new THREE.Clock();
    let raf = 0,
      shown = -1,
      frozen = false;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      const time = clock.elapsedTime;
      if (!visible) return;

      // progress through the tall section → chapter float (0..4)
      const r = section.getBoundingClientRect();
      const span = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = still ? 0 : clamp(-r.top / span);
      const f = p * (CHAPTERS.length - 1);
      const i0 = Math.floor(f),
        i1 = Math.min(CHAPTERS.length - 1, i0 + 1);
      const k = smooth(clamp((f - i0 - 0.25) / 0.5)); // hold on each pose, then glide
      const active = Math.round(f);
      if (active !== shown) {
        shown = active;
        setChapter(active);
      }

      // camera
      tmpP.copy(POSES[i0].pos).lerp(POSES[i1].pos, k);
      tmpT.copy(POSES[i0].tgt).lerp(POSES[i1].tgt, k).multiplyScalar(0.7);
      tmpP.x += tiltX * 0.5;
      tmpP.y -= tiltY * 0.3;
      // leaving the section: finish the camera move at once and stop the heavy render so scrolling out stays smooth
      const leaving = r.bottom < window.innerHeight - 2;
      if (leaving && frozen) return;
      frozen = leaving;
      const ease = leaving ? 1 : 1 - Math.pow(0.0015, dt);
      camPos.lerp(tmpP, ease);
      camTgt.lerp(tmpT, ease);
      camera.position.copy(camPos);
      camera.lookAt(camTgt);

      // turntable: slow spin on the overview, square-on otherwise; drag adds to it
      const spinOn = 1 - clamp(f * 2);
      turntable.rotation.y = (still ? -0.35 : Math.sin(time * 0.25) * 0.5 * spinOn) + dragX;

      // per-chapter effects, each fading in around its chapter
      const near = (n: number) => clamp(1 - Math.abs(f - n) * 1.6);
      const e1 = near(1),
        e2 = near(2),
        e3 = near(3),
        e4 = near(4);
      // the highlighted chapter's parts explode out of the assembled machine, float, then settle back
      const out = (e: number) => smooth(clamp(e * 1.4));
      const outs = [0, out(e1), out(e2), out(e3), out(e4)];
      const o2 = outs[2];
      parts.forEach((pt) => {
        const E = outs[pt.ch];
        pt.o.position.copy(pt.base).addScaledVector(pt.off, E);
        pt.o.position.y += Math.sin(time * 1.1 + pt.ph) * 0.045 * E;
      });
      if (hoodMat) {
        hoodMat.opacity = 1;
        hoodMat.depthWrite = true;
      }
      cylinders.forEach((c, n) => {
        const fire = 0.5 + 0.5 * Math.sin(time * 9 - n * 1.9);
        c.position.y = 1.52 + fire * 0.05 * e1;
      });
            cylMat.opacity = e1;
      cylMat.emissiveIntensity = e1 * (0.6 + 0.4 * Math.sin(time * 9));
      (block.material as THREE.MeshStandardMaterial).opacity = e1 * 0.85;
      gearMat.opacity = e2;
      gearMat.emissiveIntensity = e2 * 0.7;
      gears.forEach((g, n) => {
        g.rotation.z = time * (n % 2 ? -2.6 : 1.8) * (n === 1 ? 1.5 : 1);
        g.position.z = 0.72 + o2 * (1.2 + n * 0.25); // gear set fans out to the side
      });
      arms.position.x = -0.3 - outs[3] * 1.1; // floats out with the rear linkage
      arms.rotation.z = -0.15 - e3 * (0.35 + 0.08 * Math.sin(time * 2));
      weightMat.opacity = e3;
      weightMat.emissiveIntensity = e3 * 0.4;
      springMat.opacity = e4;
      springMat.emissiveIntensity = e4 * (0.5 + 0.5 * Math.sin(time * 5));
      springs.forEach((s, n) => {
        s.position.y = 1.6 + outs[4] * 0.7;
        s.scale.setScalar(1 + e4 * 0.25 * Math.sin(time * 5 + n));
      });
      axion.wheels.forEach((w) => (w.rotation.z -= dt * 0.6 * (1 - e3)));

      // pins: only the active chapter's label shows
      anchors.forEach((a, n) => {
        const pin = pins.current[n];
        if (!pin) return;
        proj.copy(a);
        axion.group.localToWorld(proj);
        proj.project(camera);
        const on = n === active && n > 0 && proj.z < 1;
        pin.style.opacity = on ? "1" : "0";
        pin.style.transform = `translate3d(${((proj.x + 1) / 2) * el.clientWidth}px, ${((1 - proj.y) / 2) * el.clientHeight}px, 0)`;
      });

      composer.render();
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
      });
      envTex.dispose();
      pmrem.dispose();
      composer.dispose();
      grain.dispose();
      bgTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const c = CHAPTERS[chapter];
  return (
    <section ref={wrap} data-tone="dark" data-immersive className="relative h-[400vh] text-sand-50" style={{ background: "#26301a" }}>
      <div className="sticky top-0 h-svh overflow-hidden" style={{ background: "radial-gradient(120% 90% at 60% 60%, #55642f 0%, #2f3a1d 55%, #1c2312 100%)" }}>
        <div ref={holder} className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing [&>canvas]:size-full" aria-label="Interactive 3D model of the CLAAS AXION 820" role="img" />

        {/* labels pinned to the model */}
        {CHAPTERS.map((ch, n) => (
          <div
            key={ch.key}
            ref={(d) => {
              pins.current[n] = d;
            }}
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-500"
          >
            <span className="relative -ms-2 -mt-2 block size-4 rounded-full border-2 border-[#c6f35c] bg-[#c6f35c]/30">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#c6f35c]/50" />
            </span>
            <span className="absolute start-4 -top-9 h-px w-16 origin-left -rotate-[30deg] bg-[#c6f35c]" />
            <span className="absolute start-[4.5rem] -top-[4.4rem] rounded-none border border-[#c6f35c]/60 bg-black/35 px-3 py-1 font-mono text-[11px] tracking-[0.14em] whitespace-nowrap uppercase backdrop-blur">
              {ch.title[lang]}
            </span>
          </div>
        ))}

        {/* chapter copy + big figure */}
        <div className="wrap pointer-events-none relative flex h-full flex-col justify-between pt-28 pb-10 md:pb-14">
          <div className="flex items-start justify-between gap-6">
            <span />
            <ol className="flex gap-1.5" aria-hidden>
              {CHAPTERS.map((ch, n) => (
                <li key={ch.key} className={`h-1 rounded-full transition-all duration-500 ${n === chapter ? "w-8 bg-[#c6f35c]" : "w-3 bg-sand-50/30"}`} />
              ))}
            </ol>
          </div>
          <div key={c.key} className="grid items-end gap-6 [animation:axin_.7s_cubic-bezier(.2,.7,.2,1)] md:grid-cols-12">
            <div className="md:col-span-5">
              <h2 className=" text-[clamp(30px,3.4vw,52px)] leading-[1.02] font-medium tracking-[-0.03em] text-balance">{c.title[lang]}</h2>
              <p className="mt-4 max-w-[440px] text-[16px] leading-[1.55] text-sand-50/85">{c.body[lang]}</p>
            </div>
            <div className="md:col-span-4 md:col-start-9 md:text-end">
              <p className="text-[clamp(64px,8vw,132px)] leading-[0.85] font-medium tracking-[-0.05em] text-[#c6f35c]">{c.stat}</p>
              <p className="mt-2 text-[15px] text-sand-50/85">{c.statLabel[lang]}</p>
            </div>
          </div>
        </div>
        <style>{`@keyframes axin { from { opacity: 0; transform: translateY(24px); filter: blur(6px) } to { opacity: 1; transform: none; filter: none } }`}</style>
      </div>
    </section>
  );
}
