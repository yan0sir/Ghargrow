"use client";

import { useEffect, useRef } from "react";

/*
 * Barely-there moving backdrop for the light sections of Services and About: a field of tiny seeds that open into leaves as a slow wave
 * passes over them, then close again. They shrink away around text and photos, so only the empty space is filled, and they
 * line up from one section to the next. Runs only while on screen; still for reduced motion and lite mode. The section
 * needs `relative isolate`.
 */
const GAP = 36; // px between seeds
const FRAME = 1000 / 30;
const TONES = [0.11, 0.13, 0.16, 0.19]; // strength of the logo green, from seed to open leaf

export function LeafWave() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const still = document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0,
      H = 0,
      top = 0,
      raf = 0,
      gone = false,
      last = 0;
    let leaves: { x: number; y: number; k: number }[] = [];

    const draw = (ms: number) => {
      const t = ms / 1000;
      ctx.clearRect(0, 0, W, H);
      const paths = TONES.map(() => new Path2D());
      for (const { x, y, k } of leaves) {
        // two slow waves crossing, so the front of the wave bends instead of running dead straight
        const p = x * 0.0052 + y * 0.0042 + 0.9 * Math.sin(y * 0.0035 - x * 0.002 + t * 0.1) - t * 0.32;
        const open = ((1 + Math.sin(p)) / 2) ** 2.2; // 0 seed, 1 open leaf
        const a = -1.25 + open * 0.6;
        const l = (1.2 + open * 5.6) * k; // half length
        const f = 1.25 - open * 0.45; // seeds are round, leaves slender
        const c = Math.cos(a) * l,
          s = Math.sin(a) * l,
          Y = y - top;
        const path = paths[Math.min(TONES.length - 1, Math.floor(open * TONES.length))];
        path.moveTo(x - c, Y - s);
        path.quadraticCurveTo(x + s * f, Y - c * f, x + c, Y + s);
        path.quadraticCurveTo(x - s * f, Y + c * f, x - c, Y - s);
      }
      paths.forEach((path, i) => {
        ctx.fillStyle = `rgb(67 120 14 / ${TONES[i]})`;
        ctx.fill(path);
      });
    };
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (ms - last < FRAME - 2) return;
      last = ms;
      draw(ms);
    };
    /* where the leaves stand, and how big each may be (k) given the distance to the nearest text or photo */
    const plant = () => {
      const o = cv.getBoundingClientRect();
      const range = document.createRange();
      const boxes = Array.from(cv.parentElement!.querySelectorAll<HTMLElement>("h1, h2, h3, p, li, a, button, img, span:not([aria-hidden])"))
        .map((el) => {
          const e = el.getBoundingClientRect();
          // text: only as wide as its words; heights come from the element, as lines not yet revealed sit lower
          range.selectNodeContents(el);
          const w = el.matches("img, a, button") ? e : range.getBoundingClientRect();
          return { l: w.left - o.left, r: w.right - o.left, t: e.top - o.top, b: e.bottom - o.top };
        })
        .filter((x) => x.r > x.l && x.b > x.t);
      leaves = [];
      for (let row = Math.floor(top / GAP); row * GAP < top + H + GAP; row++) {
        const y = row * GAP;
        for (let x = row % 2 ? GAP / 2 : 0; x < W + GAP; x += GAP) {
          let d = 99;
          for (const q of boxes) d = Math.min(d, Math.hypot(Math.max(q.l - x, 0, x - q.r), Math.max(q.t - y + top, 0, y - top - q.b)));
          const k = Math.min(1, (d - 12) / 26);
          if (k > 0.25) leaves.push({ x, y, k });
        }
      }
    };
    const size = () => {
      if (gone) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = cv.clientWidth;
      H = cv.clientHeight;
      top = cv.getBoundingClientRect().top + window.scrollY;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      plant();
      draw(still ? 0 : performance.now());
    };
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    document.fonts?.ready.then(size); // text widths change once the fonts are in
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !still) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full" />;
}
