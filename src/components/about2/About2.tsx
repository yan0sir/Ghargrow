"use client";

import { useEffect, useRef } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { anton, jbMono } from "./fonts";
import { LAND_DOTS } from "./landDots";
import "./about2.css";

/*
 * About 2: a scroll-led company story in four beats.
 *  1. Globe hero: a live dotted globe (canvas, orthographic) turns gently around Libya, with pins and raised
 *     route arcs from our partner's factory to our branches; the headline arrives with a stepped glitch.
 *  2. Horizon glow: the hero holds while a curved green "planet edge" rises over it, slows near the top and fades.
 *  3. Stats: photo + headline pinned on the left, intro and counting figures scroll past on the right.
 *  4. Services: a field photo pulls back onto a dark band, giant letters slide behind it, then the service cards
 *     slide in from the side and sweep from lime to white. Everything after the load is driven by scroll.
 */

export type About2Icon = "wrench" | "cap" | "gear" | "box" | "truck";
export type About2Copy = {
  hl: string[];
  lede: string;
  talk: string;
  servicesBtn: string;
  pins: { name: string; lat: number; lon: number; side?: "end" }[];
  arcs: [number, number][];
  photo: string;
  big: string[];
  intro: string[];
  links: { label: string; href: string }[];
  stats: { n: number; dec?: number; suffix?: string; c: string }[];
  scenePhoto: string;
  giant: string;
  lead: string[];
  leadP: string[];
  cards: { title: [string, string]; body: string; icon: About2Icon }[];
  pill: { label: string; href: string };
  kmh: string;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeIO = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const D2R = Math.PI / 180;
const GREEN = "67,120,14";

const ICONS: Record<About2Icon, React.ReactNode> = {
  wrench: <path d="M14.5 5.5a4.5 4.5 0 0 0 5.8 5.8l-8.6 8.6a2.2 2.2 0 0 1-3.1-3.1l8.6-8.6a4.5 4.5 0 0 1 2.7-5.3l-2.6 2.6.4 2.2 2.2.4 2.6-2.6" />,
  cap: <path d="M2 9.5 12 5l10 4.5L12 14 2 9.5Zm4 2v4.5c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5M22 9.5v5" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3" />
      <circle cx="12" cy="12" r="6.5" />
    </>
  ),
  box: <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9ZM3.5 7.5 12 12l8.5-4.5M12 12v9M7.8 5.3l8.5 4.5" />,
  truck: (
    <>
      <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3.2v2.8h-7" />
      <circle cx="6.5" cy="17" r="1.8" />
      <circle cx="16.5" cy="17" r="1.8" />
    </>
  ),
};

// stepped double-exposure reveal (Web Animations), green ghost + ink ghost
const glitchIn = (el: HTMLElement, delay: number) => {
  const a = el.animate(
    [
      { offset: 0, opacity: 0, clipPath: "inset(0 100% 0 0)", transform: "translateX(-.05em)", textShadow: `-.12em 0 0 rgba(${GREEN},.8), .07em 0 0 rgba(20,20,15,.25)` },
      { offset: 0.3, opacity: 1, clipPath: "inset(0 38% 0 0)", transform: "translateX(.035em)", textShadow: `.09em 0 0 rgba(${GREEN},.65), -.05em 0 0 rgba(20,20,15,.3)` },
      { offset: 0.55, opacity: 0.8, clipPath: "inset(0 0 0 0)", transform: "translateX(-.018em)", textShadow: `-.045em 0 0 rgba(${GREEN},.55), .025em 0 0 rgba(20,20,15,.2)` },
      { offset: 0.78, opacity: 1, clipPath: "inset(0 0 0 0)", transform: "translateX(.008em)", textShadow: `.015em 0 0 rgba(${GREEN},.35)` },
      { offset: 1, opacity: 1, clipPath: "inset(0 0 0 0)", transform: "none", textShadow: "none" },
    ],
    { duration: 900, delay, easing: "steps(14, end)", fill: "backwards" },
  );
  a.onfinish = () => el.classList.remove("a2-ent");
  return a;
};
const fadeUp = (el: HTMLElement, delay: number, dy: number, dur = 800) => {
  const a = el.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: "none" }], { duration: dur, delay, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
  a.onfinish = () => el.classList.remove("a2-ent");
  return a;
};

export function About2({ t }: { t: About2Copy }) {
  const { openContact } = useSite();
  const hwrapRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const gwrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hfRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const hzRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const photoImgRef = useRef<HTMLElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const de = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rtl = getComputedStyle(de).direction === "rtl";
    const hwrap = hwrapRef.current!,
      hero = heroRef.current!,
      gwrap = gwrapRef.current!,
      canvas = canvasRef.current!,
      copy = copyRef.current!,
      hz = hzRef.current!,
      track = trackRef.current!,
      scene = sceneRef.current!,
      photo = photoRef.current!,
      photoImg = photoImgRef.current!,
      giant = giantRef.current!,
      band = bandRef.current!,
      strip = stripRef.current!,
      speedEl = speedRef.current!;
    const ctx = canvas.getContext("2d")!;
    const lines = [...hero.querySelectorAll<HTMLElement>(".a2-ln")];
    const cards = [...strip.querySelectorAll<HTMLElement>(".a2-card")];

    // land dots → unit vectors
    const N = LAND_DOTS.length / 2;
    const P = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const lon = (LAND_DOTS[i * 2] / 10) * D2R,
        lat = (LAND_DOTS[i * 2 + 1] / 10) * D2R;
      P[i * 3] = Math.cos(lat) * Math.sin(lon);
      P[i * 3 + 1] = Math.sin(lat);
      P[i * 3 + 2] = Math.cos(lat) * Math.cos(lon);
    }
    const vec = (lat: number, lon: number): [number, number, number] => [Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R), Math.cos(lat * D2R) * Math.cos(lon * D2R)];
    const pins = t.pins.map((p) => ({ ...p, v: vec(p.lat, p.lon) }));
    // great-circle arcs, lifted off the surface (long arcs rise higher)
    const arcs = t.arcs.map(([a, b]) => {
      const A = pins[a].v,
        B = pins[b].v;
      const w = Math.acos(clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1));
      const pts: [number, number, number][] = [];
      for (let i = 0; i < 57; i++) {
        const s = i / 56;
        const ka = Math.sin((1 - s) * w) / Math.sin(w),
          kb = Math.sin(s * w) / Math.sin(w);
        const lift = 1 + (0.07 + (0.42 * w) / Math.PI) * Math.sin(Math.PI * s);
        pts.push([(A[0] * ka + B[0] * kb) * lift, (A[1] * ka + B[1] * kb) * lift, (A[2] * ka + B[2] * kb) * lift]);
      }
      return pts;
    });

    // ---------- layout: units, modes, sizes ----------
    const A = 2.4; // screens of scroll for the pull-back
    let vw = 0,
      vh = 0,
      heroH = 0,
      uv = 1,
      up = 1,
      port = false,
      land = false,
      hp = false,
      sticky = false,
      dpr = 1,
      cw = 0,
      ch = 0,
      hwrapTop = 0,
      hwrapH = 0,
      trackTop = 0,
      B = 1,
      stripW = 0,
      giantW = 0,
      edgeFrac = 0.46;
    const layout = () => {
      vw = de.clientWidth;
      vh = de.clientHeight;
      port = vw <= vh;
      land = !port && vh < 500;
      hp = port || land || vw < 768;
      sticky = !port && !land && vh >= 520;
      de.classList.toggle("a2-port", port);
      de.classList.toggle("a2-land", land);
      de.classList.toggle("a2-hp", hp);
      de.classList.toggle("a2-sticky", sticky);
      const uc = vh < 520 && !port ? Math.min(vw / 1440, Math.max(vh / 900, 0.6)) : Math.min(vw / 1440, vh / 900);
      const u = land ? vh / 430 : hp ? Math.min(vw / 430, 1.4) : Math.min(vw / 1440, vh / 960);
      de.style.setProperty("--a2-uc", `${uc}px`);
      de.style.setProperty("--a2-us", `${vw / 1440}px`);
      de.style.setProperty("--a2-u", `${u}px`);
      de.style.setProperty("--a2-hf-top", `${Math.max(0, (vh - 900 * uc) / 2)}px`);
      if (land) {
        const cb = copy.getBoundingClientRect().bottom - hero.getBoundingClientRect().top;
        de.style.setProperty("--a2-hero-h", `${Math.max(vh, 900 * uc, cb + 28)}px`);
      } else de.style.removeProperty("--a2-hero-h");
      heroH = hero.offsetHeight;
      uv = Math.max(vw / 1440, heroH / 900);
      up = (1.25 * vw) / 800;
      de.style.setProperty("--a2-uv", `${uv}px`);
      hwrap.style.height = sticky ? "" : `${Math.max(1.65 * vh, heroH + 0.12 * vh)}px`;
      // canvas covers its box at device resolution
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cw = gwrap.clientWidth;
      ch = gwrap.clientHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      // services track: clip stretch A + strip stretch B
      stripW = strip.scrollWidth;
      giantW = giant.scrollWidth;
      B = ((stripW + 0.45 * vw) / vw) * 1.1;
      track.style.height = `${(1 + A + B) * vh}px`;
      edgeFrac = hp ? 0.4 : 0.48;
      scene.style.setProperty("--edge-px", `${edgeFrac * vh}px`);
      hwrapTop = hwrap.getBoundingClientRect().top + window.scrollY;
      hwrapH = hwrap.offsetHeight;
      trackTop = track.getBoundingClientRect().top + window.scrollY;
    };

    // ---------- globe ----------
    const t0 = performance.now();
    const buckets: Path2D[] = [];
    const drawGlobe = (time: number, alphaAll: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      let s: number, x0: number, y0: number;
      if (port) {
        s = up;
        x0 = vw - 1440 * up;
        y0 = 16 - 130 * up;
      } else {
        s = uv;
        x0 = vw - 1440 * uv;
        y0 = Math.min(0, (heroH - 900 * uv) / 2);
      }
      let cx = x0 + 1166 * s;
      const cy = y0 + 530 * s,
        R = 400 * s;
      if (rtl) cx = vw - cx; // the globe sits opposite the copy
      const fade = reduced ? 1 : 1 - Math.pow(1 - clamp(time / 1.1), 3);
      ctx.globalAlpha = fade * alphaAll;
      // view: a slow sway centred on Libya (land drifts left → right and back)
      const L = (reduced ? 38 : 38 - 16 * Math.sin(time * 0.09)) * D2R,
        T = 9 * D2R;
      const cL = Math.cos(L),
        sL = Math.sin(L),
        cT = Math.cos(T),
        sT = Math.sin(T);
      const proj = (x: number, y: number, z: number) => {
        const x1 = x * cL - z * sL,
          z1 = x * sL + z * cL;
        return [x1, y * cT - z1 * sT, y * sT + z1 * cT];
      };
      // 1. haze + rim glow
      let g = ctx.createRadialGradient(cx - 0.05 * R, cy + 0.08 * R, 0.9 * R, cx - 0.05 * R, cy + 0.08 * R, 1.5 * R);
      g.addColorStop(0, `rgba(${GREEN},.45)`);
      g.addColorStop(0.12, "rgba(108,154,53,.28)");
      g.addColorStop(0.4, "rgba(169,201,138,.16)");
      g.addColorStop(1, "rgba(230,239,218,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
      // 2. sphere body, lit from the upper right
      g = ctx.createRadialGradient(cx + 0.3 * R, cy - 0.42 * R, 0.05 * R, cx + 0.1 * R, cy - 0.15 * R, 1.25 * R);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.55, "#f7f8f2");
      g.addColorStop(0.85, "#eaf0de");
      g.addColorStop(1, "#d6e3c2");
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // 3. inner limb shading
      g = ctx.createRadialGradient(cx, cy, 0.8 * R, cx, cy, R);
      g.addColorStop(0, `rgba(${GREEN},0)`);
      g.addColorStop(0.75, `rgba(${GREEN},.10)`);
      g.addColorStop(1, `rgba(${GREEN},.40)`);
      ctx.fillStyle = g;
      ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      g = ctx.createLinearGradient(cx - 0.8 * R, cy + 0.8 * R, cx + 0.2 * R, cy - 0.2 * R);
      g.addColorStop(0, `rgba(${GREEN},.28)`);
      g.addColorStop(1, `rgba(${GREEN},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      // 4. land dots in five depth buckets
      for (let b = 0; b < 5; b++) buckets[b] = new Path2D();
      const rd = Math.max(0.9, 1.75 * s);
      for (let i = 0; i < N; i++) {
        const [x, y, z] = proj(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
        if (z <= 0.02) continue;
        const px = cx + R * x,
          py = cy - R * y;
        if (px < -4 || px > cw + 4 || py < -4 || py > ch + 4) continue;
        const rr = rd * (0.5 + 0.5 * Math.sqrt(z));
        const p = buckets[Math.min(4, Math.floor(z * 5.5))];
        p.moveTo(px + rr, py);
        p.arc(px, py, rr, 0, Math.PI * 2);
      }
      ctx.fillStyle = "#14140f";
      const base = ctx.globalAlpha;
      for (let b = 0; b < 5; b++) {
        ctx.globalAlpha = base * (0.22 + b * 0.19);
        ctx.fill(buckets[b]);
      }
      ctx.globalAlpha = base;
      ctx.restore();
      // 5. rim + highlight
      ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.strokeStyle = `rgba(${GREEN},.38)`;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.8, -2.4, -0.3);
      ctx.stroke();
      // 6. route arcs, drawn along their length, hidden behind the globe
      ctx.strokeStyle = `rgba(${GREEN},.85)`;
      ctx.lineWidth = Math.max(1, 1.15 * s);
      arcs.forEach((pts, i) => {
        const k = reduced ? 1 : clamp((time - 1.0 - i * 0.18) / 1.1);
        if (k <= 0) return;
        const end = Math.floor(k * 56);
        ctx.beginPath();
        let pen = false;
        for (let j = 0; j <= end; j++) {
          const [x, y, z] = proj(...pts[j]);
          const vis = z > 0 || x * x + y * y > 1;
          const px = cx + R * x,
            py = cy - R * y;
          if (vis) {
            if (pen) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
            pen = true;
          } else pen = false;
        }
        ctx.stroke();
      });
      // 7. pins + labels
      const lab = port ? Math.max(9.5, 12.5 * s) : Math.max(10, 12.5 * s);
      ctx.font = `500 ${lab}px ${getComputedStyle(hero).getPropertyValue("--font-jb") || "monospace"}, ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      pins.forEach((p, i) => {
        const [x, y, z] = proj(...p.v);
        const k = reduced ? 1 : clamp((time - 0.8 - i * 0.16) / 0.6);
        const a = clamp(z * 5) * k;
        if (a <= 0) return;
        ctx.globalAlpha = base * a;
        const px = cx + R * x,
          py = cy - R * y,
          pr = Math.max(3, 4.6 * s);
        ctx.beginPath();
        ctx.arc(px, py, pr + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fillStyle = "#43780e";
        ctx.fill();
        ctx.fillStyle = "#14140f";
        ctx.letterSpacing = "0.05em";
        if (p.side) {
          // label beside the pin (towards the outside of the globe), for pins that sit close together
          ctx.textAlign = rtl ? "right" : "left";
          ctx.fillText(p.name.toUpperCase(), px + (rtl ? -1 : 1) * (pr + 6), py + 0.36 * lab);
          ctx.textAlign = "center";
        } else ctx.fillText(p.name.toUpperCase(), px, py - (pr + 0.55 * lab));
      });
      ctx.globalAlpha = 1;
    };

    // ---------- entrance ----------
    const entranceEnd = reduced ? 0 : 520 + 900;
    if (!reduced) {
      lines.forEach((el, i) => glitchIn(el, 260 + i * 130));
      const lede = hero.querySelector<HTMLElement>(".a2-lede"),
        btns = hero.querySelector<HTMLElement>(".a2-btns");
      if (lede) fadeUp(lede, 900, 14);
      if (btns) fadeUp(btns, 1040, 14);
    } else hero.querySelectorAll(".a2-ent").forEach((e) => e.classList.remove("a2-ent"));

    // ---------- stats reveals ----------
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target as HTMLElement;
          io.unobserve(el);
          const kind = el.dataset.rv;
          if (reduced) {
            el.querySelectorAll(".a2-ent").forEach((e) => e.classList.remove("a2-ent"));
            el.classList.remove("a2-ent");
            el.querySelectorAll<HTMLElement>(".a2-n").forEach((n) => (n.textContent = Number(n.dataset.n).toFixed(Number(n.dataset.dec || 0)) + (n.dataset.suf || "")));
            return;
          }
          if (kind === "photo") {
            el.classList.remove("a2-ent");
            el.animate([{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0)" }], { duration: 1100, easing: "cubic-bezier(.7,0,.2,1)", fill: "backwards" });
            el.firstElementChild?.animate([{ transform: "scale(1.12)" }, { transform: "none" }], { duration: 1600, easing: "cubic-bezier(.2,.7,.2,1)" });
            const intro = el.closest(".a2-stats")?.querySelector<HTMLElement>(".a2-intro");
            if (intro) fadeUp(intro, 250, 14, 900);
          } else if (kind === "big") {
            el.querySelectorAll<HTMLElement>(".a2-ln").forEach((l, i) => glitchIn(l, i * 130));
          } else if (kind === "stat") {
            el.classList.remove("a2-ent");
            el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
            el.animate([{ ["--hl" as string]: 0 }, { ["--hl" as string]: 1 }], { duration: 900, delay: 60, easing: "cubic-bezier(.7,0,.2,1)", fill: "backwards" });
            const n = el.querySelector<HTMLElement>(".a2-n")!;
            glitchIn(n, 60);
            const to = Number(n.dataset.n),
              dec = Number(n.dataset.dec || 0),
              suf = n.dataset.suf || "";
            const st = performance.now() + 60;
            const step = (now: number) => {
              const k = clamp((now - st) / 1600);
              n.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(dec) + suf;
              if (k < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -15% 0px" },
    );
    statsRef.current!.querySelectorAll("[data-rv]").forEach((el) => io.observe(el));

    // --hl must be a registered number to animate
    try {
      (CSS as unknown as { registerProperty: (o: object) => void }).registerProperty({ name: "--hl", syntax: "<number>", inherits: false, initialValue: "1" });
    } catch {}

    // ---------- the one loop ----------
    let raf = 0,
      lastY = window.scrollY,
      lastT = performance.now(),
      speed = 0,
      speedShown = -1,
      ph = -1;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const sy = window.scrollY;
      const time = (now - t0) / 1000;

      // glow edge e (1 = screen bottom), then the hero's response
      const e = (hwrapTop + hwrapH - sy) / vh - 0.47;
      const kk = clamp((0.95 - e) / 0.42);
      copy.style.opacity = String(1 - kk);
      copy.style.transform = `translate3d(0, ${-5 * kk}vh, 0)`;
      if (now - t0 > entranceEnd) {
        const on = kk > 0 && kk < 1;
        const j = on ? ((Math.floor(kk * 16) * 9301 + 49297) % 233280) / 233280 - 0.5 : 0;
        lines.forEach((l, i) => {
          const o = j * 0.09 * (i % 2 ? -1 : 1);
          l.style.transform = on ? `translateX(${o}em)` : "";
          l.style.textShadow = on ? `${-1.6 * o}em 0 0 rgba(${GREEN},${0.7 * kk + 0.15}), ${0.8 * o}em 0 0 rgba(20,20,15,.25)` : "";
          l.style.clipPath = kk > 0 ? `inset(0 ${kk * kk * 100}% 0 0)` : "";
        });
      }
      if (sticky) hero.style.visibility = e < -0.06 ? "hidden" : "";
      else hero.style.visibility = "";
      canvas.style.opacity = String(0.45 + 0.55 * clamp(e / 0.7));
      if (e >= -0.1 && hero.getBoundingClientRect().bottom > 0) drawGlobe(reduced ? 3 : time, 1);

      // horizon glow
      const drawn = e > 0.12 ? e : -0.03 + 0.15 * Math.exp((e - 0.12) / 0.15);
      const gOp = 1 - easeIO(clamp((-0.12 - e) / 0.4));
      if (gOp < 0.002 || e > 1.04) hz.style.display = "none";
      else {
        const Rx = Math.max(0.75 * vw, 0.9 * vh),
          Ry = 0.72 * vh,
          cyy = drawn * vh - Ry;
        const st = (f: number, c: string) => `${c} ${(f * Rx).toFixed(1)}px`;
        hz.style.display = "block";
        hz.style.opacity = String(gOp);
        hz.style.background = `radial-gradient(${Rx}px ${Ry}px at 50% ${cyy}px, ${[
          st(0, "rgba(241,238,233,0)"),
          st(0.985, "rgba(230,239,218,0)"),
          st(1, "rgba(214,228,196,.6)"),
          st(1.06, "#b9d29a"),
          st(1.14, "#7fa94c"),
          st(1.236, "#43780e"),
          st(1.32, "#7fa94c"),
          st(1.42, "#a9c98a"),
          st(1.53, "#dde8cd"),
          st(1.65, "#f1eee9"),
        ].join(", ")})`;
      }

      // services scene
      const q = clamp((sy - trackTop) / (A * vh));
      const rr = clamp((sy - trackTop - A * vh) / (B * vh));
      const k = smooth(q);
      const edge = edgeFrac * vh;
      const boxH = edge - Math.max(hp ? 96 : 110, 0.13 * vh);
      const boxW = Math.min(hp ? 0.9 * vw : 0.56 * vw, boxH * 1.55);
      const bx = (vw - boxW) / 2,
        by = edge - boxH;
      photo.style.left = `${bx * k}px`;
      photo.style.top = `${by * k}px`;
      photo.style.width = `${vw + (boxW - vw) * k}px`;
      photo.style.height = `${vh + (boxH - vh) * k}px`;
      photoImg.style.transform = `scale(${1.18 - 0.18 * k})`;
      band.style.setProperty("--band-px", `${vh + (edge - vh) * smooth(clamp(q * 1.15 - 0.15))}px`);
      band.style.top = `${vh + (edge - vh) * smooth(clamp(q * 1.15 - 0.15))}px`;
      const dir = rtl ? -1 : 1;
      strip.style.transform = `translate3d(${dir * (vw - rr * (stripW + 0.45 * vw))}px,0,0)`;
      giant.style.transform = `translate3d(${dir * (vw - rr * (giantW + vw))}px,0,0)`;
      cards.forEach((c) => {
        const b = c.getBoundingClientRect();
        const lead = rtl ? (vw - b.right) / vw : b.left / vw;
        c.style.setProperty("--s", `${clamp((0.98 - lead) / 0.3, -0.4, 1.6) * 100}%`);
      });
      const p2 = q >= 0.94 ? 1 : 0;
      if (p2 !== ph) {
        ph = p2;
        scene.style.setProperty("--ph", String(p2));
      }
      // speed readout: smoothed scroll speed
      const dt = Math.max(1, now - lastT);
      const inst = Math.min(99, (Math.abs(sy - lastY) / dt) * 1000 / 32);
      speed += (inst - speed) * 0.1;
      lastY = sy;
      lastT = now;
      const sv = Math.round(speed);
      if (sv !== speedShown) {
        speedShown = sv;
        speedEl.textContent = String(sv).padStart(2, "0");
      }
    };

    layout();
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => layout());
    ro.observe(de);
    ro.observe(strip);
    window.addEventListener("resize", layout);
    document.fonts?.ready.then(layout);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("resize", layout);
      ["a2-port", "a2-land", "a2-hp", "a2-sticky"].forEach((c) => de.classList.remove(c));
      ["--a2-uc", "--a2-us", "--a2-u", "--a2-uv", "--a2-hf-top", "--a2-hero-h"].forEach((v) => de.style.removeProperty(v));
    };
  }, [t]);

  return (
    <div className={`a2 ${anton.variable} ${jbMono.variable}`}>
      {/* 1. globe hero */}
      <div ref={hwrapRef} className="a2-hwrap">
        <section ref={heroRef} id="top" className="a2-hero" aria-label={t.hl.join(" ")}>
          <div ref={gwrapRef} className="a2-gwrap">
            <canvas ref={canvasRef} aria-hidden />
          </div>
          <div ref={hfRef} className="a2-hf">
            <div ref={copyRef} className="a2-copy">
              <h1 className="a2-hl a2-caps">
                {t.hl.map((l) => (
                  <span key={l} className="a2-ln a2-ent">
                    {l}
                  </span>
                ))}
              </h1>
              <p className="a2-lede a2-ent">{t.lede}</p>
              <div className="a2-btns a2-ent">
                <button type="button" onClick={() => openContact()} className="a2-btn a2-mono is-fill">
                  {t.talk}
                </button>
                <a href="#services" className="a2-btn a2-mono">
                  {t.servicesBtn}
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
      <div ref={hzRef} className="a2-hz" aria-hidden />

      {/* 2. stats */}
      <section ref={statsRef} id="about" className="a2-stats">
        <div className="a2-pin">
          <div className="a2-ph a2-ent" data-rv="photo">
            <i style={{ backgroundImage: `url(${t.photo})` }} />
          </div>
          <h2 className="a2-big a2-caps" data-rv="big">
            {t.big.map((l) => (
              <span key={l} className="a2-ln a2-ent">
                {l}
              </span>
            ))}
          </h2>
        </div>
        <div className="a2-col">
          <div className="a2-intro a2-ent">
            {t.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div className="a2-links">
              {t.links.map((l) => (
                <a key={l.href} href={l.href}>
                  {l.label}
                </a>
              ))}
            </div>
          </div>
          <ul className="a2-nums">
            {t.stats.map((s) => (
              <li key={s.c} className="a2-ent" data-rv="stat">
                {/* the count-up writes this text directly, so React must not own it */}
                <span
                  className="a2-n a2-caps"
                  data-n={s.n}
                  data-dec={s.dec ?? 0}
                  data-suf={s.suffix ?? ""}
                  dangerouslySetInnerHTML={{ __html: (0).toFixed(s.dec ?? 0) + (s.suffix ?? "") }}
                />
                <span className="a2-c">{s.c}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. services scroll scene */}
      <section ref={trackRef} id="services" className="a2-track" aria-label={t.lead.join(" ")}>
        <div ref={sceneRef} className="a2-scene">
          <div ref={giantRef} className="a2-giant a2-caps" aria-hidden>
            {t.giant}
          </div>
          <div ref={photoRef} className="a2-photo">
            <i ref={photoImgRef} style={{ backgroundImage: `url(${t.scenePhoto})` }} />
          </div>
          <span className="a2-speed a2-mono" aria-hidden>
            <span ref={speedRef} dangerouslySetInnerHTML={{ __html: "00" }} /> {t.kmh}
          </span>
          <div ref={bandRef} className="a2-band">
            <div ref={stripRef} className="a2-strip">
              <div className="a2-lead">
                <h2 className="a2-caps">
                  {t.lead.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </h2>
                <div className="a2-lead-p">
                  {t.leadP.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </div>
              {t.cards.map((c, i) => (
                <article key={c.title.join(" ")} className="a2-card" style={i ? undefined : { borderInlineStart: 0 }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    {ICONS[c.icon]}
                  </svg>
                  <h3 className="a2-caps">
                    {c.title[0]}
                    <br />
                    {c.title[1]}
                  </h3>
                  <p>{c.body}</p>
                </article>
              ))}
            </div>
            <div className="a2-pill">
              <a href={t.pill.href} className="a2-mono">
                {t.pill.label}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
