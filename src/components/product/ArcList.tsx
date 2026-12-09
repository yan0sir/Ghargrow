"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Arc list (after the React Bits Pro "Arc List"), driven by page scroll:
 * the section pins while you scroll through it; the titles turn along an arc beside the image, one entry per stretch
 * of scroll. Clicking a title scrolls the page to it. Titles fade and shrink with distance, the image cross-fades
 * with a slow zoom, and a progress rail + counter track where you are. Everything glides on one eased value, so
 * nothing jumps (no looping wrap, fixed-height rows).
 */
export type ArcItem = { key: string; title: string; subtitle?: string; image: string };

type Props = {
  items: ArcItem[];
  aside?: ReactNode; // section heading, shown on the left while pinned
  spacing?: number;
  curve?: number;
  fade?: number;
  shrink?: number;
  fontSize?: number;
  textColor?: string;
  activeColor?: string;
  imageWidth?: number;
  imageAspect?: number;
  ariaLabel?: string;
  perItemVh?: number; // scroll length per entry
};

export function ArcList({
  items,
  aside,
  spacing = 104,
  curve = 0.5,
  fade = 0.38,
  shrink = 0.1,
  fontSize = 34,
  textColor = "#737373",
  activeColor = "#B19EEF",
  imageWidth = 360,
  imageAspect = 0.78,
  ariaLabel = "List",
  perItemVh = 55,
}: Props) {
  const n = items.length;
  const wrap = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);
  const target = useRef(0);
  const cur = useRef(0);

  // scroll progress through the pinned stretch → continuous target index; one rAF eases pos toward it
  useEffect(() => {
    const el = wrap.current!;
    const read = () => {
      const r = el.getBoundingClientRect();
      const span = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / span));
      target.current = p * (n - 1);
    };
    let raf = 0,
      last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      read();
      const k = 1 - Math.exp(-dt * 9);
      const next = cur.current + (target.current - cur.current) * k;
      if (Math.abs(next - cur.current) > 0.0004) {
        cur.current = next;
        setPos(next);
      }
      raf = requestAnimationFrame(step);
    };
    read();
    cur.current = target.current;
    setPos(target.current);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n]);

  const jump = (i: number) => {
    const el = wrap.current!;
    const span = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + (span * i) / Math.max(1, n - 1);
    window.scrollTo({ top: top + 2, behavior: "smooth" });
  };

  const active = Math.round(pos);
  const R = spacing / Math.max(0.05, curve * 0.32);
  const pad = (x: number) => String(x).padStart(2, "0");

  return (
    <div ref={wrap} style={{ height: `${100 + perItemVh * (n - 1)}vh` }} className="relative">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden">
        <div className="wrap grid w-full items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            {aside}
            {/* counter + progress rail */}
            <div className="mt-10 flex items-center gap-4 text-[14px] tabular-nums" style={{ color: textColor }}>
              <span style={{ color: activeColor }}>{pad(active + 1)}</span>
              <span className="relative h-px w-32 overflow-hidden bg-current/30">
                <span className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto" style={{ width: `${(pos / Math.max(1, n - 1)) * 100}%`, background: activeColor }} />
              </span>
              <span>{pad(n)}</span>
            </div>
          </div>

          <div role="listbox" aria-label={ariaLabel} className="flex min-h-[360px] flex-col items-center gap-12 sm:flex-row sm:gap-16">
            {/* image: cross-fade with a slow zoom on the active one */}
            <div className="relative w-full shrink-0 overflow-hidden rounded-[14px] shadow-[0_30px_60px_-30px_rgba(0,0,0,.55)]" style={{ maxWidth: imageWidth, aspectRatio: `${imageAspect}` }}>
              {items.map((it, i) => {
                const w = Math.max(0, 1 - Math.abs(i - pos));
                return (
                  <Image
                    key={it.key}
                    src={it.image}
                    alt=""
                    fill
                    sizes={`${imageWidth}px`}
                    className="object-cover will-change-transform"
                    style={{ opacity: w, transform: `scale(${1.12 - 0.12 * w})` }}
                  />
                );
              })}
            </div>

            {/* titles on the arc */}
            <div dir="ltr" className="relative h-[420px] w-full flex-1 overflow-hidden md:h-[520px]">
              {items.map((it, i) => {
                const d = i - pos;
                const ad = Math.abs(d);
                const th = (d * spacing) / R;
                const x = R * (Math.cos(th) - 1);
                const y = R * Math.sin(th);
                const on = i === active;
                const w = Math.max(0, 1 - ad); // how "active" this row is, continuous
                return (
                  <button
                    key={it.key}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => jump(i)}
                    className="absolute top-1/2 left-8 h-[2.2em] origin-left text-start whitespace-nowrap will-change-transform"
                    style={{
                      transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translateY(-50%) rotate(${th.toFixed(4)}rad) scale(${Math.max(0.5, 1 - ad * shrink).toFixed(3)})`,
                      opacity: Math.max(0, 1 - ad * fade),
                      fontSize,
                      fontWeight: 600,
                      lineHeight: 1.1,
                    }}
                  >
                    <span aria-hidden className="absolute top-[0.32em] -left-7 text-[18px] leading-none" style={{ opacity: w * 0.85, color: activeColor }}>
                      ›
                    </span>
                    <span style={{ color: w > 0.5 ? activeColor : textColor, transition: "color .3s" }}>{it.title}</span>
                    {it.subtitle && (
                      <span className="absolute top-full left-0 text-[15px] font-normal" style={{ color: textColor, opacity: w, transform: `translateY(${(1 - w) * -6}px)` }}>
                        {it.subtitle}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
