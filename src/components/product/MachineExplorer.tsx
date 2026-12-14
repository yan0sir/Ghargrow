"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { BUILD, CHAPTERS } from "./rigs";
import type { RigKind } from "./rigKinds";
import type { Locale } from "@/lib/i18n";

/*
 * Scroll-driven 3D explorer, one per machine (see rigs.ts for each model and its chapters).
 * The section is tall; its stage sticks to the screen while you scroll through five chapters:
 * an overview turntable, then four systems that light up, move and float out of the machine in turn.
 * Drag (or move the mouse) to tilt the view. Reduced motion / lite: a still, posed view.
 */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function MachineExplorer({ lang, kind, name }: { lang: Locale; kind: RigKind; name: string }) {
  const CH = CHAPTERS[kind];
  const wrap = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const copy = useRef<HTMLDivElement>(null);
  const outro = useRef<HTMLDivElement>(null);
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
    // three draws a background texture as a plane in the scene; keep it out of the occlusion pass or it shows up black
    const ao = gtao.render.bind(gtao);
    gtao.render = (...a: Parameters<typeof ao>) => {
      scene.background = null;
      ao(...a);
      scene.background = bgTex;
    };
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

    const rig = BUILD[kind]();
    if (rig.ao) {
      // bars a few pixels wide: short reach and a lighter touch, or the shading turns to grain along their edges
      gtao.updateGtaoMaterial({ radius: rig.ao });
      gtao.blendIntensity = 0.55;
    }
    if (rig.reach) {
      // long machines: wider floor and shadow
      floor.scale.setScalar(rig.reach / 7);
      Object.assign(key.shadow.camera, { left: -rig.reach, right: rig.reach, top: rig.reach, bottom: -rig.reach, far: 45 });
      key.shadow.camera.updateProjectionMatrix();
    }
    const sway = rig.sway ?? 1;
    const turntable = new THREE.Group();
    turntable.scale.setScalar(rig.scale);
    scene.add(turntable);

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
      if (m.userData.keep) return m; // highlight materials stay as they are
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
    rig.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
      const mat = mesh.material;
      if (Array.isArray(mat)) mesh.material = mat.map((x) => ((x as THREE.MeshStandardMaterial).isMeshStandardMaterial ? upgrade(x as THREE.MeshStandardMaterial) : x));
      else if ((mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) mesh.material = upgrade(mat as THREE.MeshStandardMaterial);
    });

    // soft contact shadow right under the machine, so it sits on the floor
    // drawn in the shader (no canvas texture), so it looks the same on every GPU
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(rig.contact[0], rig.contact[1]),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: "varying vec2 v; void main(){ float d = length(v - 0.5) * 2.; gl_FragColor = vec4(0., 0., 0., 0.55 * (1. - smoothstep(0., 1., d))); }",
      }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.01;
    rig.root.position.copy(rig.offset); // centre the body on the turntable
    turntable.add(rig.root);
    turntable.add(contact);
    const parts = rig.parts.map((pt) => ({ ...pt, base: pt.o.position.clone(), ph: Math.random() * 6 }));
    let POSES = rig.poses;
    const rtl = getComputedStyle(section).direction === "rtl"; // the closing copy sits on the other side
    const anchors = rig.anchors;
    const spin = rig.spin ?? 1;

    const size = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.fov = w / h < 0.9 ? 46 : 34;
      POSES = (w / h < 0.9 && rig.narrow) || rig.poses;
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
      camTgt = POSES[0].tgt.clone().multiplyScalar(rig.scale);
    const tmpP = new THREE.Vector3(),
      tmpT = new THREE.Vector3(),
      proj = new THREE.Vector3();
    const clock = new THREE.Clock();
    let raf = 0,
      shown = -1,
      frozen = false,
      side = 0;
    const flip: boolean[] = [];
    // the chapters use the first MAIN of the scroll; the rest glides into a held closing view (model to the side)
    const MAIN = 0.78;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      const time = clock.elapsedTime;
      if (!visible) return;

      // progress through the tall section → chapter float (0..4)
      const r = section.getBoundingClientRect();
      const span = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = still ? 0 : clamp(-r.top / span);
      const f = clamp(p / MAIN) * (CH.length - 1);
      const o = still ? 0 : smooth(clamp((p - MAIN) / 0.12)); // closing view, then held to the end
      const i0 = Math.floor(f),
        i1 = Math.min(CH.length - 1, i0 + 1);
      const k = smooth(clamp((f - i0 - 0.25) / 0.5)); // hold on each pose, then glide
      const active = Math.round(f);
      if (active !== shown) {
        shown = active;
        setChapter(active);
      }

      // camera
      tmpP.copy(POSES[i0].pos).lerp(POSES[i1].pos, k);
      tmpT.copy(POSES[i0].tgt).lerp(POSES[i1].tgt, k);
      tmpP.lerp(POSES[0].pos, o);
      tmpT.lerp(POSES[0].tgt, o).multiplyScalar(rig.scale);
      tmpP.x += tiltX * 0.5 * sway;
      tmpP.y -= tiltY * 0.3 * sway;
      // leaving the section: finish the camera move at once and stop the heavy render so scrolling out stays smooth
      const leaving = r.bottom < window.innerHeight - 2;
      if (leaving && frozen) return;
      frozen = leaving;
      const ease = leaving ? 1 : 1 - Math.pow(0.0015, dt);
      camPos.lerp(tmpP, ease);
      camTgt.lerp(tmpT, ease);
      camera.position.copy(camPos);
      camera.lookAt(camTgt);
      // closing view: slide the picture so the machine sits on the right, beside the closing copy
      const w = el.clientWidth,
        h = el.clientHeight;
      const s = w >= 768 ? Math.round((rtl ? 0.2 : -0.2) * o * w) : 0;
      if (s !== side) {
        side = s;
        if (s) camera.setViewOffset(w, h, s, 0, w, h);
        else camera.clearViewOffset();
      }
      if (copy.current) copy.current.style.opacity = String(1 - clamp(o * 2));
      if (outro.current) {
        outro.current.style.opacity = String(clamp(o * 2 - 1));
        outro.current.style.transform = `translate3d(0, ${((1 - o) * 24).toFixed(1)}px, 0)`;
      }

      // turntable: slow spin on the overview, square-on otherwise; drag adds to it
      const spinOn = 1 - clamp(f * 2);
      turntable.rotation.y = (still ? -0.35 * spin : Math.sin(time * 0.25) * 0.5 * spinOn * spin) * (1 - o) + (0.15 + Math.sin(time * 0.2) * 0.12) * o * spin + dragX;

      // per-chapter effects, each fading in around its chapter
      const near = (n: number) => clamp(1 - Math.abs(f - n) * 1.6);
      const e = CH.map((_, n) => (n ? near(n) * (1 - o) : 0));
      // the highlighted chapter's parts explode out of the assembled machine, float, then settle back
      const outs = e.map((x) => smooth(clamp(x * 1.4)));
      parts.forEach((pt) => {
        const E = outs[pt.ch] ?? 0;
        pt.o.position.copy(pt.base).addScaledVector(pt.off, E);
        pt.o.position.y += Math.sin(time * 1.1 + pt.ph) * 0.045 * E;
      });
      rig.update({ time, dt, f, e, outs, o });

      // pins: only the active chapter's label shows
      anchors.forEach((a, n) => {
        const pin = pins.current[n];
        if (!pin) return;
        proj.copy(a);
        rig.root.localToWorld(proj);
        proj.project(camera);
        const on = n === active && n > 0 && proj.z < 1 && o < 0.02;
        const x = ((proj.x + 1) / 2) * w,
          y = ((1 - proj.y) / 2) * h;
        // label goes to the left near the right edge (with a dead band, so it never flickers between sides)
        const fl = flip[n] ? x > w * 0.58 : x > w * 0.7;
        if (fl !== !!flip[n]) {
          flip[n] = fl;
          if (fl) pin.dataset.flip = "";
          else delete pin.dataset.flip;
        }
        pin.style.opacity = on ? "1" : "0";
        pin.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });

      composer.render();
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      rig.dispose?.();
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
  }, [kind, CH]);

  const c = CH[chapter];
  return (
    <section ref={wrap} data-tone="dark" data-immersive className="relative h-[520vh] text-sand-50" style={{ background: "#26301a" }}>
      <div className="sticky top-0 h-svh overflow-hidden" style={{ background: "radial-gradient(120% 90% at 60% 60%, #55642f 0%, #2f3a1d 55%, #1c2312 100%)" }}>
        <div ref={holder} className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing [&>canvas]:size-full" aria-label={`Interactive 3D model of the ${name}`} role="img" />

        {/* labels pinned to the model */}
        {CH.map((ch, n) => (
          <div
            key={ch.key}
            ref={(d) => {
              pins.current[n] = d;
            }}
            aria-hidden
            dir="ltr"
            className="group pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-300"
          >
            {/* dot on the anchor, a leader line from its rim, and the label at the end of the line */}
            <span className="absolute -top-2 -left-2 block size-4 rounded-full border-2 border-[#c6f35c] bg-[#c6f35c]/30" />
            <svg width="1" height="1" className="absolute top-0 left-0 overflow-visible group-data-[flip]:-scale-x-100 max-md:hidden" aria-hidden>
              <path d="M5.7 -5.7 L46 -46 H64" fill="none" stroke="#c6f35c" strokeWidth="1.25" />
            </svg>
            <span className="absolute top-[-46px] left-16 -translate-y-1/2 rounded-none border border-[#c6f35c]/60 bg-black/35 px-3 py-1 font-mono text-[11px] tracking-[0.14em] whitespace-nowrap uppercase backdrop-blur group-data-[flip]:right-16 group-data-[flip]:left-auto max-md:hidden">
              {ch.title[lang]}
            </span>
          </div>
        ))}

        {/* pale pads, hoses and steel run behind the copy on the irrigation models: shade that corner */}
        {["pivot", "smallpivot", "linear", "icontrol"].includes(kind) && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#141a0d]/85 to-transparent" aria-hidden />}

        {/* chapter copy + big figure */}
        <div className="wrap pointer-events-none relative flex h-full flex-col justify-between pt-28 pb-10 md:pb-24">
          <div className="flex items-start justify-between gap-6">
            <span />
            <ol className="flex gap-1.5" aria-hidden>
              {CH.map((ch, n) => (
                <li key={ch.key} className={`h-1 rounded-full transition-all duration-500 ${n === chapter ? "w-8 bg-[#c6f35c]" : "w-3 bg-sand-50/30"}`} />
              ))}
            </ol>
          </div>
          <div ref={copy}>
          <div key={c.key} className="grid items-end gap-6 [animation:axin_.7s_cubic-bezier(.2,.7,.2,1)] md:grid-cols-12">
            <div className="md:col-span-5">
              <h2 className=" text-[clamp(30px,3.4vw,52px)] leading-[1.02] font-medium tracking-[-0.03em] text-balance">{c.title[lang]}</h2>
              <p className="mt-4 max-w-[440px] text-[16px] leading-[1.55] text-sand-50/85">{c.body[lang]}</p>
            </div>
            <div className="md:col-span-4 md:col-start-9 md:text-end">
              <p className="text-[clamp(64px,8vw,132px)] leading-[0.85] font-medium tracking-[-0.05em] text-[#c6f35c]"><bdi dir="ltr">{c.stat}</bdi></p>
              <p className="mt-2 text-[15px] text-sand-50/85">{c.statLabel[lang]}</p>
            </div>
          </div>
          </div>
        </div>

        {/* closing view: the machine rests on the right; its systems recap on the left */}
        <div ref={outro} className="wrap pointer-events-none absolute inset-0 flex items-center opacity-0 max-md:items-end max-md:bg-gradient-to-t max-md:from-[#141a0d]/95 max-md:via-[#141a0d]/75 max-md:via-45% max-md:to-transparent max-md:to-70% max-md:pb-28" aria-hidden={chapter < CH.length - 1}>
          <div className="w-full max-w-[440px]">
            <h2 className="text-[clamp(34px,4vw,64px)] leading-[1.02] font-medium tracking-[-0.03em] text-balance">{name}</h2>
            <ul className="mt-8 border-b border-sand-50/20">
              {CH.slice(1).map((ch) => (
                <li key={ch.key} className="flex items-baseline justify-between gap-6 border-t border-sand-50/20 py-3.5">
                  <span className="text-[16px] text-sand-50/85">{ch.title[lang]}</span>
                  <span className="text-[20px] font-medium tracking-[-0.02em] text-[#c6f35c]"><bdi dir="ltr">{ch.stat}</bdi></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <style>{`@keyframes axin { from { opacity: 0; transform: translateY(24px); filter: blur(6px) } to { opacity: 1; transform: none; filter: none } }`}</style>
      </div>
    </section>
  );
}
