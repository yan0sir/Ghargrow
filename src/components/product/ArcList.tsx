"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/*
 * Arc list, built to the React Bits Pro "Arc List" spec (no licence key here, so written locally):
 * image preview on the left, titles turning along an arc beside it. Wheel (one notch = one entry), drag with
 * momentum, click, arrow keys and autoplay (the active title fills left to right as the timer runs) all turn it.
 * Titles fade and shrink with distance; the image blurs across while the list turns. Loops by default.
 */
export type ArcItem = { key: string; title: string; subtitle?: string; image: string };

type Props = {
  items: ArcItem[];
  curve?: number;
  spacing?: number;
  visible?: number;
  fade?: number;
  shrink?: number;
  fontSize?: number;
  fontWeight?: number;
  textColor?: string;
  activeColor?: string;
  indicator?: boolean;
  subtitles?: boolean;
  autoplay?: boolean;
  interval?: number;
  pauseOnHover?: boolean;
  loop?: boolean;
  wheel?: boolean;
  draggable?: boolean;
  smoothing?: number;
  inertia?: number;
  imageWidth?: number;
  imageAspect?: number;
  imageRadius?: number;
  gap?: number;
  imageBlur?: number;
  ariaLabel?: string;
  className?: string;
};

export function ArcList({
  items,
  curve = 0.5,
  spacing = 76,
  visible = 3,
  fade = 0.35,
  shrink = 0.1,
  fontSize = 30,
  fontWeight = 600,
  textColor = "#737373",
  activeColor = "#B19EEF",
  indicator = true,
  subtitles = true,
  autoplay = true,
  interval = 3.5,
  pauseOnHover = true,
  loop = true,
  wheel = true,
  draggable = true,
  smoothing = 0.45,
  inertia = 0.6,
  imageWidth = 340,
  imageAspect = 0.78,
  imageRadius = 14,
  gap = 64,
  imageBlur = 18,
  ariaLabel = "Projects",
  className = "",
}: Props) {
  const n = items.length;
  const root = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0); // continuous position, animated
  const [target, setTarget] = useState(0);
  const [fill, setFill] = useState(0); // autoplay progress 0..1
  const hovered = useRef(false);
  const posRef = useRef(0);
  const targetRef = useRef(0);
  targetRef.current = target;

  const norm = (v: number) => (loop ? ((v % n) + n) % n : Math.max(0, Math.min(n - 1, v)));
  const go = (t: number) => {
    const clamped = loop ? t : Math.max(0, Math.min(n - 1, t));
    setTarget(clamped);
    setFill(0);
  };
  const active = Math.round(norm(target));

  // glide pos toward target
  useEffect(() => {
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = 1 - Math.exp(-dt / Math.max(0.01, smoothing / 4));
      posRef.current += (targetRef.current - posRef.current) * k;
      if (Math.abs(targetRef.current - posRef.current) < 0.0005) posRef.current = targetRef.current;
      setPos(posRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [smoothing]);

  // autoplay with fill timer
  useEffect(() => {
    if (!autoplay || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!(pauseOnHover && hovered.current)) {
        setFill((f) => {
          const nf = f + dt / interval;
          if (nf >= 1) {
            setTarget((t) => (loop || t < n - 1 ? t + 1 : 0));
            return 0;
          }
          return nf;
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoplay, interval, pauseOnHover, loop, n]);

  // wheel: one notch = one entry
  useEffect(() => {
    const el = listRef.current;
    if (!el || !wheel) return;
    let lock = 0;
    const onWheel = (e: WheelEvent) => {
      const dir = Math.sign(e.deltaY);
      const t = targetRef.current;
      if (!loop && ((dir > 0 && t >= n - 1) || (dir < 0 && t <= 0))) return; // let the page scroll at the ends
      e.preventDefault();
      const now = performance.now();
      if (now - lock < 220 || !dir) return;
      lock = now;
      go(t + dir);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wheel, loop, n]);

  // drag with momentum
  const drag = useRef<{ y: number; start: number; v: number; t: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (!draggable) return;
    drag.current = { y: e.clientY, start: targetRef.current, v: 0, t: performance.now() };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const now = performance.now();
    const next = d.start - (e.clientY - d.y) / spacing;
    d.v = (next - targetRef.current) / Math.max(1, now - d.t);
    d.t = now;
    targetRef.current = next;
    setTarget(next);
    setFill(0);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    go(Math.round(targetRef.current + d.v * 1000 * inertia * 0.25));
  };

  // arc geometry: centre of the circle sits behind the image, active slot is the rightmost point
  const R = spacing / Math.max(0.05, curve * 0.35);
  const offset = (i: number) => {
    let d = i - pos;
    if (loop) d = ((((d + n / 2) % n) + n) % n) - n / 2;
    return d;
  };

  // image blur follows the turn
  const frac = Math.abs(pos - Math.round(pos));
  const imgBlur = imageBlur * Math.min(1, frac * 2);

  return (
    <div
      ref={root}
      role="listbox"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); go(Math.round(target) + 1); }
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); go(Math.round(target) - 1); }
      }}
      onMouseEnter={() => (hovered.current = true)}
      onMouseLeave={() => (hovered.current = false)}
      className={`flex min-h-[360px] flex-col items-center outline-none sm:flex-row ${className}`}
      style={{ gap }}
    >
      <div className="relative w-full shrink-0 overflow-hidden" style={{ maxWidth: imageWidth, aspectRatio: `${imageAspect}`, borderRadius: imageRadius }}>
        {items.map((it, i) => (
          <Image
            key={it.key}
            src={it.image}
            alt=""
            fill
            sizes={`${imageWidth}px`}
            className="object-cover transition-opacity duration-500"
            style={{ opacity: i === active ? 1 : 0, filter: i === active && imgBlur > 0.3 ? `blur(${imgBlur}px)` : undefined }}
          />
        ))}
      </div>

      <div
        ref={listRef}
        dir="ltr"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={`relative h-[min(560px,80vh)] min-h-[360px] w-full flex-1 overflow-hidden select-none ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
        style={{ touchAction: "pan-x" }}
      >
        {items.map((it, i) => {
          const d = offset(i);
          const ad = Math.abs(d);
          if (ad > visible + 0.6) return null;
          const th = (d * spacing) / R;
          const x = R * (Math.cos(th) - 1);
          const y = R * Math.sin(th);
          const op = Math.max(0, 1 - ad * fade) * Math.min(1, visible + 0.6 - ad);
          const sc = Math.max(0.4, 1 - ad * shrink);
          const on = i === active && ad < 0.5;
          const p = on && autoplay ? fill : on ? 1 : 0;
          return (
            <button
              key={it.key}
              type="button"
              role="option"
              aria-selected={on}
              onClick={() => go(Math.round(target) + Math.round(d))}
              className="absolute top-1/2 left-8 origin-left text-start whitespace-nowrap"
              style={{ transform: `translate(${x}px, calc(${y}px - 50%)) rotate(${th}rad) scale(${sc})`, opacity: op, fontSize, fontWeight, lineHeight: 1.1 }}
            >
              {indicator && (
                <span aria-hidden className="absolute top-[0.55em] -left-7 text-[18px] leading-none transition-opacity duration-300" style={{ opacity: on ? 0.8 : 0, color: textColor }}>
                  ›
                </span>
              )}
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: `linear-gradient(90deg, ${activeColor} ${p * 100}%, ${textColor} ${p * 100}%)` }}
              >
                {it.title}
              </span>
              {subtitles && it.subtitle && (
                <span className="block overflow-hidden text-[15px] font-normal transition-all duration-300" style={{ color: textColor, maxHeight: on ? 30 : 0, opacity: on ? 1 : 0, marginTop: on ? 6 : 0 }}>
                  {it.subtitle}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
