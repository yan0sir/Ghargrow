"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { BODY_D, LEAF_BOX, LEAF_D } from "./loaderShapes";

/** the mark's box (loaderShapes are traced at 600 x 554) */
const BW = 600,
  BH = 554;
/** a point inside the left G link: the exit zooms into it so the field fills the screen */
const ZX = 120,
  ZY = 330;
/** the leaf pair's centre in the mark, and how much bigger it starts (alone, centred) */
const LX = (LEAF_BOX[0] + LEAF_BOX[2]) / 2,
  LY = (LEAF_BOX[1] + LEAF_BOX[3]) / 2,
  LK = (BH * 0.62) / (LEAF_BOX[3] - LEAF_BOX[1]);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * First-visit preloader (once per session, skippable by click): a window cut in the shape of the logo's leaf
 * looks onto the 3D farm field, large in the centre. It then settles into its place in the logo and the two G links
 * push up beneath it. When the page is ready the mark zooms open into the field and the overlay fades onto the live scene.
 */
export function Loader() {
  const [show, setShow] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const leafEl = useRef<SVGPathElement>(null);
  const bodyEl = useRef<SVGPathElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const done = useRef(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("gg-intro")) return;
      sessionStorage.setItem("gg-intro", "1");
    } catch {}
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only state read after hydration
    setShow(true);
  }, []);

  useEffect(() => {
    if (!show) return;
    const leaf = leafEl.current!,
      body = bodyEl.current!;
    const el = root.current!;
    document.documentElement.style.overflow = "hidden";

    // the mask's place on screen: centred, about 44% of the short side
    // s: the window opens, leaf: 0 big in the centre -> 1 in its place, body: 0 tucked under the baseline -> 1 in place
    const frame = { s: 0, zoom: 1, leaf: 0, body: 0 };
    const place = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      const base = (Math.min(w, h) * 0.44) / BH;
      const s = base * frame.s * frame.zoom;
      // the zoom pivots on (ZX, ZY) in the mark, which stays where it sits at zoom 1
      const px = w / 2 + (ZX - BW / 2) * base * frame.s,
        py = h / 2 + (ZY - BH / 2) * base * frame.s;
      const g = `translate(${px - ZX * s} ${py - ZY * s}) scale(${s})`;
      const k = lerp(LK, 1, frame.leaf);
      leaf.setAttribute("transform", `${g} translate(${lerp(BW / 2, LX, frame.leaf)} ${lerp(BH / 2, LY, frame.leaf)}) scale(${k}) translate(${-LX} ${-LY})`);
      // the links rise from the mark's baseline: they grow up from it while sliding the last bit into place
      body.setAttribute("transform", `${g} translate(0 ${BH + (1 - frame.body) * 40}) scale(1 ${Math.max(0.0001, frame.body)}) translate(0 ${-BH})`);
    };
    window.addEventListener("resize", place);

    // loading: the counter eases toward 90% on its own and finishes when the page has loaded
    const prog = { v: 0 };
    const draw = () => {
      bar.current!.style.transform = `scaleX(${prog.v})`;
      pct.current!.textContent = `${Math.round(prog.v * 100)}%`;
    };
    const crawl = gsap.to(prog, { v: 0.9, duration: 3, ease: "power2.out", onUpdate: draw });
    const loaded = new Promise<void>((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", () => r(), { once: true })));

    place();
    const tl = gsap.timeline({ onUpdate: place });
    // 1. the leaf opens from nothing, big in the centre
    tl.to(frame, { s: 1, duration: 0.9, ease: "expo.out" })
      // 2. it glides into its place in the logo
      .to(frame, { leaf: 1, duration: 1.1, ease: "power3.inOut" }, 0.8)
      // 3. the G links push up beneath it
      .to(frame, { body: 1, duration: 0.9, ease: "expo.out" }, 1.55);

    let exitTl: gsap.core.Timeline | null = null;
    const exit = () => {
      if (done.current) return;
      done.current = true;
      crawl.kill();
      exitTl = gsap
        .timeline({
          onUpdate: place,
          onComplete: () => {
            document.documentElement.style.overflow = "";
            setShow(false);
          },
        })
        .to(prog, { v: 1, duration: 0.35, ease: "power1.out", onUpdate: draw })
        .to(tl, { progress: 1, duration: 0.3 }, 0)
        // 3. the mark zooms open into the field, then the overlay fades onto the live scene
        .to(frame, { zoom: 60, duration: 1.2, ease: "expo.in" }, 0.45)
        .to("[data-loader-ui]", { autoAlpha: 0, duration: 0.3 }, 0.45)
        .to(el, { autoAlpha: 0, duration: 0.5, ease: "power1.out" }, 1.55);
    };
    Promise.all([loaded, new Promise((r) => setTimeout(r, 2700))]).then(exit);
    el.addEventListener("click", exit);

    return () => {
      window.removeEventListener("resize", place);
      el.removeEventListener("click", exit);
      tl.kill();
      crawl.kill();
      exitTl?.kill();
      document.documentElement.style.overflow = "";
    };
  }, [show]);

  if (!show) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[200] bg-green-900" aria-hidden>
      <svg className="absolute inset-0 size-full">
        <defs>
          <clipPath id="gg-loader-mask" clipPathUnits="userSpaceOnUse">
            <path ref={leafEl} d={LEAF_D} transform="scale(0)" />
            <path ref={bodyEl} d={BODY_D} transform="scale(0)" />
          </clipPath>
        </defs>
        <image href="/media/loader-field.webp" x="0" y="0" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" clipPath="url(#gg-loader-mask)" />
      </svg>
      <div data-loader-ui className="absolute end-[var(--gutter)] bottom-8 flex items-center gap-5 text-sand-50/80">
        <span className="relative block h-px w-[clamp(120px,14vw,220px)] bg-sand-50/20">
          <span ref={bar} className="absolute inset-0 origin-left bg-green-300 rtl:origin-right" style={{ transform: "scaleX(0)" }} />
        </span>
        <span ref={pct} className="w-10 text-end font-mono text-[12px] tabular-nums">
          0%
        </span>
      </div>
    </div>
  );
}
