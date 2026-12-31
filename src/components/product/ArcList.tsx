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
export type ArcItem = { key: string; title: string; body?: string; image: string };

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
  imageAspect = 1,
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
  // geometry: tyre centred behind the photo at x = C; titles sit just outside its rim (radius RT)
  // the photo covers the tyre except its right-hand side, which shows past the photo's right edge
  const TYRE = 260;
  const S = TYRE * 2; // photo is a square as tall as the tyre
  const C = TYRE * 1.45; // tyre centre
  const RT = TYRE + 34;
  const step = spacing / RT; // radians between titles, the tyre turns by the same amount
  const pad = (x: number) => String(x).padStart(2, "0");

  return (
    <div ref={wrap} style={{ height: `${100 + perItemVh * (n - 1)}vh` }} className="relative">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden pt-[var(--nav)]">
        <div className="wrap grid w-full items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div>
            {aside}
            {/* the active entry's description, under the heading */}
            {items[active]?.body && (
              <p key={items[active].key} className="mt-6 max-w-[440px] text-[20px] leading-[1.4] font-medium tracking-[-0.01em] [animation:arcin_.5s_ease-out]" style={{ color: activeColor }}>
                {items[active].body}
              </p>
            )}
            <style>{`@keyframes arcin { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }`}</style>
            {/* counter + progress rail */}
            <div className="mt-10 flex items-center gap-4 text-[14px] tabular-nums" style={{ color: textColor }}>
              <span style={{ color: activeColor }}>{pad(active + 1)}</span>
              <span className="relative h-px w-32 overflow-hidden bg-current/30">
                <span className="absolute inset-y-0 left-0 rtl:right-0 rtl:left-auto" style={{ width: `${(pos / Math.max(1, n - 1)) * 100}%`, background: activeColor }} />
              </span>
              <span>{pad(n)}</span>
            </div>
          </div>

          {/* stage: square photo in front of a tyre; the titles ride the tyre's rim and turn with it */}
          <div role="listbox" aria-label={ariaLabel} dir="ltr" className="relative h-[620px] w-full">
            <div aria-hidden className="pointer-events-none absolute top-1/2 will-change-transform" style={{ left: C - TYRE, width: TYRE * 2, height: TYRE * 2, marginTop: -TYRE, transform: `rotate(${(-pos * step).toFixed(4)}rad)` }}>
              <Image src="/images/tyre.webp" alt="" fill unoptimized className="object-contain" />
            </div>
            <div className="absolute top-1/2 overflow-hidden rounded-card shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)]" style={{ left: C + TYRE * 0.55 - S, width: S, height: S, marginTop: -S / 2 }}>
              {/* instant swap: only the active photo is shown */}
              {items.map((it, i) => (
                <Image key={it.key} src={it.image} alt="" fill sizes={`${S}px`} className="object-cover" style={{ opacity: i === active ? 1 : 0 }} />
              ))}
            </div>
            {items.map((it, i) => {
              const d = i - pos;
              const ad = Math.abs(d);
              const th = d * step;
              const x = C + RT * Math.cos(th);
              const y = RT * Math.sin(th);
              const w = Math.max(0, 1 - ad);
              return (
                <button
                  key={it.key}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onClick={() => jump(i)}
                  className="absolute top-1/2 left-0 h-[2.2em] origin-left text-start whitespace-nowrap will-change-transform"
                  style={{
                    transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translateY(-50%) rotate(${th.toFixed(4)}rad) scale(${Math.max(0.5, 1 - ad * shrink).toFixed(3)})`,
                    opacity: Math.max(0, 1 - ad * fade),
                    fontSize,
                    fontWeight: 600,
                    lineHeight: 1.1,
                  }}
                >
                  <span style={{ color: w > 0.5 ? activeColor : textColor, transition: "color .3s" }}>{it.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
