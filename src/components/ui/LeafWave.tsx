"use client";

import { useEffect, useRef } from "react";

/*
 * Moving backdrop for the light sections of Services and About: evenly spaced small leaves that tilt in a slow wave, like
 * wind crossing a field. They shrink away around text and photos, so only the empty space is filled, and they line up from one section to the next. Runs only while on screen; still for reduced
 * motion and lite mode. The section needs `relative isolate`.
 */
const GAP = 46; // px between leaves
const FRAME = 1000 / 30;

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
      ctx.beginPath();
      for (const { x, y, k } of leaves) {
        const p = x * 0.0055 + y * 0.0035 - t * 0.85;
        const gust = Math.sin(p) + 0.35 * Math.sin(p * 2.3 + y * 0.004);
        const a = -0.95 + gust * 0.75;
        const l = (8 + gust * 2) * k; // half length
        const c = Math.cos(a) * l,
          s = Math.sin(a) * l,
          Y = y - top;
        ctx.moveTo(x - c, Y - s);
        ctx.quadraticCurveTo(x + s * 0.75, Y - c * 0.75, x + c, Y + s);
        ctx.quadraticCurveTo(x - s * 0.75, Y + c * 0.75, x - c, Y - s);
      }
      ctx.fill();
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
      ctx.fillStyle = "rgb(67 120 14 / 0.22)"; // logo green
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
