"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ScrollTrigger } from "@/lib/gsap";
import { useSite } from "@/components/providers/SiteProvider";
import { buildBales, buildCombine, buildPivot, buildTractorCart, buildWheat, fieldMaterial, harvestPose, RIN, v3 } from "./models";

/*
 * "From sand to harvest": a short pinned overview. One pivot circle sits in the middle of the screen;
 * scroll waters it, grows the crop, ripens it and harvests it. Each stage's title and text sit to the
 * left or right of the model and show only while that stage is playing.
 */
const R = 40;
const RINGS = 5;
// stage windows on the journey's 0–1 progress
const STAGES: [number, number][] = [
  [0, 0.22], // water
  [0.22, 0.5], // grow
  [0.5, 0.66], // ripen
  [0.66, 1], // harvest
];

const COPY = {
  en: {
    title: "From Sand to Harvest",
    stages: [
      ["Water", "Western centre pivots turn bare sand into a field, laying an even layer of water across the whole circle."],
      ["Grow", "Within weeks the circle turns green. Seed and fertilizer from Ghargrow get the crop off to a strong start."],
      ["Ripen", "By early summer the grain turns gold and the field is ready for the combines."],
      ["Harvest", "CLAAS combines spiral in from the edge, an AXION and grain cart alongside, and Arcusin handles the bales."],
    ],
  },
  ar: {
    title: "من الرمال إلى الحصاد",
    stages: [
      ["الري", "تحوّل أنظمة Western المحورية الرمال الجرداء إلى حقل، بطبقة ماء متساوية على الدائرة كلها."],
      ["النمو", "خلال أسابيع تخضرّ الدائرة. بذور وأسمدة غرغار تمنح المحصول بداية قوية."],
      ["النضج", "مع بداية الصيف تصبح السنابل ذهبية ويصبح الحقل جاهزاً للحصادات."],
      ["الحصاد", "تدور حصادات CLAAS من الحافة نحو المركز، يرافقها جرار AXION وعربة حبوب، وتتولى Arcusin البالات."],
    ],
  },
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type Box = { x: number; y: number; w: number; h: number };
/** camera that sees the pivot (arm at rest along +x) the way the last gallery photo does; fitted to the photo's
 *  pivot point, last tower and overhang end. The 2D illustration (public/media/illus, rendered in Blender from
 *  this same camera) lines up with the photo, and this camera tells where its pivot is to land on the 3D one */
const PHOTO_CAM = { azi: 0.89, el: 0.77, dist: 31.1, x: 26.8, z: -1.47, fov: 55.5 };
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function FarmStory() {
  const { lang } = useSite();
  const t = COPY[lang];
  const root = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = holder.current!;
    const rootEl = root.current!;
    const lite = document.documentElement.classList.contains("lite");
    const mobile = window.matchMedia("(max-width: 767px)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      rootEl.style.display = "none";
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.autoClear = false;
    // the canvas covers the whole stage; the model is drawn only inside the holder square (the camera's view offset
    // puts it there)
    const stageEl = rootEl.querySelector("[data-stage]") as HTMLElement;
    const canvas = renderer.domElement;
    canvas.className = "pointer-events-none absolute inset-0 size-full";
    stageEl.prepend(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);
    scene.add(new THREE.HemisphereLight(0xeef2f6, 0x9c8158, 1.4));
    const sun = new THREE.DirectionalLight(0xfff0d6, 2.4);
    sun.position.set(-60, 90, 40);
    scene.add(sun);
    // something for the paint, glass and steel to reflect
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.5;

    /* one field: sand disc, crop, pivot, harvest machines */
    const fieldMat = fieldMaterial(R);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R + 3, 128), fieldMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.09;
    scene.add(disc);
    const wheat = buildWheat(R, mobile ? 1.4 : 0.9);
    wheat.frustumCulled = false;
    const wheatMat = wheat.material as THREE.ShaderMaterial;
    scene.add(wheat);
    const pv = buildPivot();
    scene.add(pv.group);
    const comb = buildCombine();
    const cart = buildTractorCart();
    const BALES = 46;
    const bales = buildBales(BALES);
    bales.position.y = 0.23;
    scene.add(comb.group, cart.group, bales);
    // final sweep eraser: a disc on the ground, drawn last over everything (no depth test), that clears pixels to
    // transparent inside the angle the arm has already swept. Everything is cleared along that one line, the field,
    // crop, bales, machines and pivot alike, and once the turn is complete the whole scene goes at once
    const eraserMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      blending: THREE.NoBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uStart: { value: 0 }, uSweep: { value: 0 } },
      vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uStart; uniform float uSweep; varying vec3 vW;
        void main(){ float a = atan(vW.z, vW.x); float d = mod(a - uStart, 6.2831853); if (d > uSweep) discard; gl_FragColor = vec4(0.0); }`,
    });
    const eraser = new THREE.Group();
    const ecyl = new THREE.Mesh(new THREE.CircleGeometry(R + 12, 160), eraserMat);
    ecyl.rotation.x = -Math.PI / 2;
    ecyl.position.y = 0.6;
    eraser.add(ecyl);
    eraser.renderOrder = ecyl.renderOrder = 1e6;
    eraser.visible = false;
    scene.add(eraser);
    const balePose = Array.from({ length: BALES }, (_, k) => {
      const s = (k + 0.6) / BALES;
      const p = harvestPose(R, RINGS, s);
      const out = (R - RIN) / RINGS / 2 + 0.6;
      return { s, x: Math.cos(p.a) * (p.r + out), z: Math.sin(p.a) * (p.r + out), heading: p.heading };
    });

    /* scroll: when it follows the photo strip, the stage first opens from the line the last photo closed to */
    let progress = lite ? 0.55 : 0;
    let sp = progress;
    const prev = rootEl.previousElementSibling as HTMLElement | null;
    const joined = !lite && !!prev?.matches("[data-pg]:not([data-still])") && window.matchMedia("(min-width: 768px)").matches;
    const REVEAL = joined ? 0.24 : 0; // the illustration shrinks from the photo frame onto the 3D pivot
    const EXIT = 0.2; // last stretch: one final pivot sweep erases the field behind the arm, then the stage turns sand
    const content = Array.from(stageEl.querySelectorAll<HTMLElement>("h2"));
    let exitX = 0,
      fly = joined ? 0 : 1;
    const photo = joined ? prev!.querySelector<HTMLElement>("[data-pg-track] li:last-child") : null;
    const title = stageEl.querySelector("h2") as HTMLElement;
    const ill = stageEl.querySelector<HTMLElement>("[data-ill]")!;
    const card = ill.firstElementChild as HTMLElement;
    const illField = card.querySelector<HTMLElement>("[data-field]")!;
    const illPivot = card.querySelector<HTMLElement>("[data-piv]")!;
    const photoCam = new THREE.PerspectiveCamera(PHOTO_CAM.fov, 2476 / 1600, 1, 1000);
    photoCam.position.set(
      PHOTO_CAM.x + Math.cos(PHOTO_CAM.azi) * Math.cos(PHOTO_CAM.el) * PHOTO_CAM.dist,
      Math.sin(PHOTO_CAM.el) * PHOTO_CAM.dist,
      PHOTO_CAM.z + Math.sin(PHOTO_CAM.azi) * Math.cos(PHOTO_CAM.el) * PHOTO_CAM.dist,
    );
    photoCam.lookAt(PHOTO_CAM.x, 0, PHOTO_CAM.z);
    photoCam.updateMatrixWorld();
    // two points of the pivot (centre top, overhang end) where the illustration's pivot meets the 3D one
    const PA = v3(0, 2.5, 0),
      PB = v3(44.5, 5.2, 0);
    const imgA = PA.clone().project(photoCam),
      imgB = PB.clone().project(photoCam);
    if (joined) ill.style.display = "block";
    if (joined) {
      rootEl.style.marginTop = "-100svh";
      rootEl.style.background = "linear-gradient(transparent 100svh, #f1f5f8 100svh)";
      stageEl.style.backgroundColor = "transparent";
      prev!.dataset.handoff = "";
    }
    const st = lite
      ? null
      : ScrollTrigger.create({
          trigger: rootEl,
          start: "top top",
          end: joined ? "+=460%" : "+=370%",
          pin: stageEl,
          scrub: true,
          onUpdate: (s) => {
            if (joined) fly = clamp(s.progress / REVEAL);
            progress = clamp((s.progress - REVEAL) / (1 - REVEAL - EXIT));
            const x = clamp((s.progress - (1 - EXIT)) / EXIT);
            exitX = x;
            // after the sweep the empty stage (title fading) turns the next section's sand colour; nothing moves
            const tint = ease(clamp((x - 0.75) / 0.25));
            const from = [0xf1, 0xf5, 0xf8],
              to = [0xf1, 0xee, 0xe9];
            stageEl.style.backgroundColor = fly < 1 ? "transparent" : `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * tint)).join(",")})`;
            content.forEach((c) => (c.style.opacity = x > 0 ? String(1 - clamp((x - 0.55) / 0.4)) : ""));
          },
        });

    // the holder square, in stage coordinates
    let W = 1,
      H = 1,
      hb: Box = { x: 0, y: 0, w: 1, h: 1 };
    const resize = () => {
      W = stageEl.clientWidth;
      H = stageEl.clientHeight;
      if (!W || !H) return;
      renderer.setSize(W, H, false);
      const a = el.getBoundingClientRect(),
        b = stageEl.getBoundingClientRect();
      hb = { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    ro.observe(stageEl);

    const texts = Array.from(rootEl.querySelectorAll<HTMLElement>("[data-step]"));
    const mtx = new THREE.Matrix4();
    const qq = new THREE.Quaternion();
    const up = v3(0, 1, 0);
    const clock = new THREE.Clock();
    let raf = 0;

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const time = clock.elapsedTime;
      sp += (progress - sp) * (1 - Math.pow(0.86, (dt * 1000) / 16.7));
      if (Math.abs(progress - sp) < 0.0002) sp = progress;
      const p = sp;

      /* hand-over from the gallery: before the pin a 2D illustration of the photo (same viewpoint) fades in over it;
         once pinned the illustration shrinks and turns until its pivot sits on the 3D pivot, then the 3D takes over */
      const view = hb,
        win = hb;
      let fade = 1,
        fl = 1,
        frame: Box | null = null,
        cover: Box | null = null;
      if (joined && photo) {
        const top = rootEl.getBoundingClientRect().top;
        const pre = top > 0.5;
        fl = pre ? 0 : fly;
        // (the pin puts a transform on the stage, so position: fixed would not work: shift it up to the screen top)
        ill.style.transform = pre ? `translate3d(0, ${-top}px, 0)` : "";
        stageEl.style.overflow = pre ? "visible" : "";
        fade = pre ? ease(clamp(parseFloat(prev!.style.getPropertyValue("--pg-close") || "0") / 0.7)) : 1;
        if (fl < 1) {
          // the frame where it stood when the pin began (the gallery scrolls away under the pinned stage)
          const r = photo.getBoundingClientRect();
          const dy = pre || !st ? 0 : Math.max(0, window.scrollY - st.start);
          frame = { x: r.left, y: r.top + dy, w: r.width, h: r.height };
          // the photo fills its frame (object-cover); the illustration covers the same box
          const img = photo.querySelector("img");
          const A = img?.naturalWidth ? img.naturalWidth / img.naturalHeight : 2476 / 1600;
          const cw = frame.w / frame.h > A ? frame.w : frame.h * A,
            ch = cw / A;
          cover = { x: frame.x + (frame.w - cw) / 2, y: frame.y + (frame.h - ch) / 2, w: cw, h: ch };
        }
        // the 3D comes in only once the illustration has landed on it
        fade = clamp((fl - 0.82) / 0.14);
        canvas.style.opacity = fade < 1 ? String(fade) : "";
        if (exitX === 0) title.style.opacity = fl < 1 ? String(clamp((fl - 0.5) / 0.5)) : "";
      }
      const water = clamp(p / STAGES[0][1]);
      const grow = clamp((p - STAGES[1][0]) / (STAGES[1][1] - STAGES[1][0]));
      const gold = clamp((p - STAGES[2][0]) / (STAGES[2][1] - STAGES[2][0]));
      const h = clamp((p - STAGES[3][0]) / (STAGES[3][1] - STAGES[3][0]));
      const cut = clamp((h - 0.1) / 0.85);

      /* pivot: sweeps the circle once while watering, keeps turning while the crop grows, then sits opposite the combine */
      let theta = p < STAGES[3][0] ? ease(water) * Math.PI * 2 + clamp((p - STAGES[1][0]) / 0.44) * Math.PI * 4 : cut * Math.PI * 2 * RINGS + Math.PI;
      // exit: one more full turn; everything the arm passes is erased
      const thetaEnd = Math.PI * 2 * RINGS + Math.PI;
      const sweep = ease(clamp(exitX / 0.8)) * Math.PI * 2;
      if (exitX > 0) theta = thetaEnd + sweep;
      eraser.visible = exitX > 0;
      eraserMat.uniforms.uStart.value = thetaEnd % (Math.PI * 2);
      eraserMat.uniforms.uSweep.value = sweep >= Math.PI * 2 - 0.001 ? 7 : sweep;
      // when the turn is complete nothing is left: every object goes in the same frame
      const gone = exitX > 0 && sweep >= Math.PI * 2 - 0.001;
      pv.arm.rotation.y = -theta;
      pv.wheels.forEach((w) => (w.rotation.x = (theta * 38.4) / 0.6));
      const spray = pv.spray.material as THREE.ShaderMaterial;
      const sprayOn = clamp(water * 8) * (1 - clamp((p - STAGES[3][0]) * 30));
      spray.uniforms.uTime.value = time;
      spray.uniforms.uOn.value = sprayOn;
      spray.uniforms.uPx.value = renderer.getPixelRatio() * (el.clientHeight / 900);
      pv.mist.opacity = sprayOn * 0.09;
      pv.mist.visible = sprayOn > 0.01;

      fieldMat.uniforms.uSweep.value = p < STAGES[1][0] ? ease(water) * Math.PI * 2 : 7;
      fieldMat.uniforms.uGreen.value = clamp(grow / 0.6);
      fieldMat.uniforms.uGold.value = gold;
      fieldMat.uniforms.uCut.value = cut;
      wheat.visible = p >= STAGES[1][0];
      wheatMat.uniforms.uGrow.value = grow;
      wheatMat.uniforms.uGold.value = gold;
      wheatMat.uniforms.uCut.value = cut;
      wheatMat.uniforms.uTime.value = time;
      // brighter green while it grows, fading to gold as it ripens
      const lush = grow * (1 - gold) * 0.75;
      fieldMat.uniforms.uLush.value = lush;
      wheatMat.uniforms.uLush.value = lush;

      /* combine + cart: drive in, then spiral to the centre, dropping bales */
      const arrive = clamp(h / 0.1);
      const pose = harvestPose(R, RINGS, cut);
      const x = pose.x;
      let z = pose.z,
        hd = pose.heading;
      if (arrive < 1) {
        z = THREE.MathUtils.lerp(-70, pose.z, ease(arrive));
        hd = Math.atan2(-1, 0);
      }
      comb.group.visible = cart.group.visible = bales.visible = p >= STAGES[3][0];
      comb.group.position.set(x, 0, z);
      comb.group.rotation.y = hd;
      comb.wheels.forEach((w) => (w.rotation.z = -(cut * 900 + arrive * 70)));
      if (comb.reel) comb.reel.rotation.z = -time * 3;
      const cp = harvestPose(R, RINGS, Math.max(0, cut - 0.004));
      cart.group.position.set(arrive < 1 ? x + 6 : Math.cos(cp.a) * (cp.r + 6), 0, arrive < 1 ? z - 6 : Math.sin(cp.a) * (cp.r + 6));
      cart.group.rotation.y = arrive < 1 ? hd : cp.heading;
      cart.wheels.forEach((w) => (w.rotation.z = -(cut * 1200 + arrive * 90)));
      balePose.forEach((b, k) => {
        const show = clamp((cut - b.s - 0.01) * 60);
        qq.setFromAxisAngle(up, b.heading);
        mtx.compose(v3(b.x, 0, b.z), qq, v3(show, show, show));
        bales.setMatrixAt(k, mtx);
      });
      bales.instanceMatrix.needsUpdate = true;

      /* camera: a slow orbit high over the circle */
      const azi = 0.9 + p * 0.8;
      const dist = mobile ? 200 : 175;
      camera.position.set(Math.cos(azi) * Math.cos(0.72) * dist, Math.sin(0.72) * dist, Math.sin(azi) * Math.cos(0.72) * dist);
      camera.lookAt(0, 0, 0);
      camera.aspect = view.w / view.h;
      camera.setViewOffset(view.w, view.h, -view.x, -view.y, W, H);
      camera.updateMatrixWorld();

      /* the illustration: over the photo, then shrinking (and turning) until its pivot sits on the 3D pivot */
      if (joined && cover && frame) {
        const vis = clamp(parseFloat(prev!.style.getPropertyValue("--pg-close") || "0") / 0.7);
        const e = ease(fl);
        // the two pivot points in the illustration (card px) and on the stage (3D)
        const ax = ((imgA.x + 1) / 2) * cover.w,
          ay = ((1 - imgA.y) / 2) * cover.h,
          bx = ((imgB.x + 1) / 2) * cover.w,
          by = ((1 - imgB.y) / 2) * cover.h;
        const sa = PA.clone().project(camera),
          sb = PB.clone().project(camera);
        const tax = ((sa.x + 1) / 2) * W,
          tay = ((1 - sa.y) / 2) * H,
          tbx = ((sb.x + 1) / 2) * W,
          tby = ((1 - sb.y) / 2) * H;
        const s1 = Math.hypot(tbx - tax, tby - tay) / Math.hypot(bx - ax, by - ay);
        let rot = Math.atan2(tby - tay, tbx - tax) - Math.atan2(by - ay, bx - ax);
        rot = Math.atan2(Math.sin(rot), Math.cos(rot));
        const sc = Math.exp(lerp(0, Math.log(s1), e)),
          rt = rot * e;
        // the pivot centre travels in a straight line from where it is in the photo to the 3D one
        const px = lerp(cover.x + ax, tax, e),
          py = lerp(cover.y + ay, tay, e);
        const c = Math.cos(rt) * sc,
          sn = Math.sin(rt) * sc;
        const ox = px - (c * ax - sn * ay),
          oy = py - (sn * ax + c * ay);
        card.style.width = `${cover.w}px`;
        card.style.height = `${cover.h}px`;
        card.style.transform = `matrix(${c}, ${sn}, ${-sn}, ${c}, ${ox}, ${oy})`;
        // the field is cropped to the photo frame and fades as it shrinks; only the machine lands
        illField.style.clipPath = `inset(${frame.y - cover.y}px ${cover.x + cover.w - frame.x - frame.w}px ${cover.y + cover.h - frame.y - frame.h}px ${frame.x - cover.x}px)`;
        illField.style.opacity = String(vis * (1 - ease(clamp(fl / 0.6))));
        illPivot.style.opacity = String(vis * (1 - clamp((fl - 0.86) / 0.12)));
        ill.style.visibility = fl >= 1 ? "hidden" : "";
      } else if (joined) ill.style.visibility = "hidden";
      wheatMat.uniforms.uSun.value.copy(sun.position).normalize().transformDirection(camera.matrixWorldInverse);

      /* the stage's text shows only while that stage plays */
      texts.forEach((tx, i) => {
        const [a, b] = STAGES[i];
        const on = clamp((p - a + 0.02) / 0.04) * (i === 3 ? 1 : 1 - clamp((p - b + 0.02) / 0.04));
        tx.style.opacity = String(on * (1 - exitX) * (fl < 1 ? 0 : 1));
        tx.style.transform = `translate3d(0, ${(1 - on) * 24}px, 0)`;
        tx.style.visibility = on > 0.01 ? "visible" : "hidden";
      });

      renderer.setScissorTest(false);
      renderer.clear();
      if (!gone && fade > 0.001) {
        renderer.setScissorTest(true);
        renderer.setScissor(win.x, H - win.y - win.h, win.w, win.h);
        renderer.render(scene, camera);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      for (const m of [pv, comb, cart]) m.dispose();
      ro.disconnect();
      st?.kill();
      rootEl.style.marginTop = rootEl.style.background = stageEl.style.backgroundColor = stageEl.style.overflow = title.style.opacity = "";
      if (prev) delete prev.dataset.handoff;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [lang]);

  // left column: stages 1 and 2; right column: stages 3 and 4 (like a spec sheet around the model)
  const step = (i: number, pos: string) => {
    const [title, body] = t.stages[i];
    return (
      <div
        key={i}
        data-step
        className={`invisible absolute w-[calc(100%-2*var(--gutter))] opacity-0 md:w-[min(320px,22vw)] ${pos}`}
      >
        
        <p className="h3 mt-2 border-b border-ink-900/15 pb-5">{title}</p>
        <p className="mt-5 text-[16px] leading-[1.5] text-pretty text-ink-900/70">{body}</p>
      </div>
    );
  };

  return (
    <section ref={root} className="relative bg-[#f1f5f8]">
      <div data-stage className="relative h-svh overflow-hidden bg-[#f1f5f8]">
        <h2 className="h2 absolute inset-x-0 top-[12svh] px-[var(--gutter)] text-center md:top-[10svh]">{t.title}</h2>
        {/* 2D illustration the last gallery photo turns into before the 3D takes over (desktop, shown by the script) */}
        <div data-ill aria-hidden className="pointer-events-none absolute inset-0 hidden">
          <div className="absolute top-0 left-0 origin-top-left">
            <div data-field className="absolute inset-0 bg-[url(/media/illus/pivot-field.webp)] bg-cover" />
            <div data-piv className="absolute inset-0 bg-[url(/media/illus/pivot.webp)] bg-cover" />
          </div>
        </div>
        <div ref={holder} className="absolute top-1/2 left-1/2 aspect-square w-[min(92vw,62svh)] -translate-x-1/2 -translate-y-[58%] md:w-[min(48vw,82svh)] md:-translate-y-[45%]" />
        {step(0, "start-[var(--gutter)] bottom-[8svh] md:top-[32svh] md:bottom-auto")}
        {step(1, "start-[var(--gutter)] bottom-[8svh] md:top-[58svh] md:bottom-auto")}
        {step(2, "start-[var(--gutter)] bottom-[8svh] md:start-auto md:end-[var(--gutter)] md:top-[32svh] md:bottom-auto")}
        {step(3, "start-[var(--gutter)] bottom-[8svh] md:start-auto md:end-[var(--gutter)] md:top-[58svh] md:bottom-auto")}
      </div>
    </section>
  );
}
