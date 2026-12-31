"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

/*
 * Pinned horizontal feature rail: the section sticks to the screen and vertical scrolling slides the whole row
 * (heading first, then the cards) to the left. The heading's top lines up with the top of the photos.
 * A tractor drives along the field-scrollbar at the bottom of the screen as you go.
 */
type Item = { key: string; title: string; body: string; image: string };

export function FeatureRail({ items, olive, title }: { items: Item[]; olive: string; title: string }) {
  const section = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const tractor = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const sec = section.current!;
    const el = row.current!;
    let dist = 0;
    let raf = 0;
    const rtl = () => getComputedStyle(el).direction === "rtl";
    // the section is as tall as the screen plus the sideways distance, so one px of scroll moves the row one px
    const measure = () => {
      dist = Math.max(0, el.scrollWidth - el.clientWidth);
      sec.style.height = `${window.innerHeight + dist}px`;
      render();
    };
    const render = () => {
      const r = sec.getBoundingClientRect();
      const span = Math.max(1, sec.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / span));
      el.style.transform = `translate3d(${(rtl() ? 1 : -1) * p * dist}px, 0, 0)`;
      const t = track.current,
        tr = tractor.current;
      if (t && tr && trail.current) {
        const tw = tr.getBoundingClientRect().width;
        const head = tw + p * (t.clientWidth - tw);
        tr.style.transform = `translate3d(${(rtl() ? -1 : 1) * (head - tw)}px, 0, 0)${rtl() ? " scaleX(-1)" : ""}`;
        trail.current.style.width = `${head - tw * 0.95}px`;
      }
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(render);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, []);

  // click or drag on the field-scrollbar to jump there (scrolls the page to the matching point)
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointermove" && !e.buttons) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    const sec = section.current!;
    const r = track.current!.getBoundingClientRect();
    let f = (e.clientX - r.left) / r.width;
    if (getComputedStyle(sec).direction === "rtl") f = 1 - f;
    f = Math.min(1, Math.max(0, f));
    const top = sec.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + f * (sec.offsetHeight - window.innerHeight), behavior: "instant" as ScrollBehavior });
  };

  return (
    <section ref={section} className="relative bg-sand-50" aria-label={title}>
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden border-t border-ink-900/10 pt-[var(--nav)]">
        <div className="flex min-h-0 flex-1 items-center py-8">
          {/* the row: heading, then the cards; everything slides together */}
          <div ref={row} className="flex w-full items-start ps-[var(--gutter)] will-change-transform">
            <h2
              className="w-[min(80vw,420px)] shrink-0 pe-10 text-[clamp(30px,3.2vw,48px)] leading-[1.04] font-medium tracking-[-0.03em] text-balance md:w-[30vw] md:pe-16"
              style={{ color: olive }}
            >
              {title}
            </h2>
            {items.map((f, i) => (
              <article key={f.key} className={`w-[min(78vw,340px)] shrink-0 px-7 md:w-[min(28vw,400px)] ${i ? "border-s border-ink-900/15" : "ps-0"}`}>
                <div className="relative aspect-square overflow-hidden rounded-card bg-sand-200">
                  <Image src={f.image} alt="" fill sizes="(max-width:768px) 78vw, 28vw" draggable={false} className="object-cover" />
                </div>
                <h3 className="mt-6 text-[20px] leading-tight text-ink-900">{f.title}</h3>
                <p className="mt-3 text-[16px] leading-[1.45] text-pretty text-ink-900/70">{f.body}</p>
              </article>
            ))}
            <span aria-hidden className="w-[var(--gutter)] shrink-0" />
          </div>
        </div>
        {/* progress as a field at the bottom of the screen: a tractor drives across, the sown rows trail behind it */}
        <div className="w-full">
          <div
            ref={track}
            role="presentation"
            onPointerDown={scrub}
            onPointerMove={scrub}
            className="relative h-6 cursor-pointer touch-none"
          >
            {/* standing crop ahead of the tractor: light wheat rows with fine stalks */}
            <div
              className="absolute inset-x-0 bottom-0 h-5 rounded-none"
              style={{
                background:
                  "repeating-linear-gradient(100deg, rgba(255,255,255,.22) 0 1px, transparent 1px 5px), repeating-linear-gradient(80deg, rgba(120,95,40,.25) 0 1px, transparent 1px 7px), repeating-linear-gradient(to bottom, #d8c58e 0 3px, #c2ab6c 3px 5px)",
              }}
            />
            <div
              ref={trail}
              className="absolute start-0 bottom-0 h-5 rounded-none"
              style={{
                width: 0,
                background: "repeating-linear-gradient(to bottom, #2f2416 0 2px, #4a3a26 2px 3.5px, #8f7a58 3.5px 4.5px, #4a3a26 4.5px 5px)",
              }}
            />
            <svg
              ref={tractor}
              viewBox="-160 -60 166 120"
              className="pointer-events-none absolute start-0 bottom-0 h-6 w-auto will-change-transform"
              style={{ transform: "translate3d(0, 0, 0)" }}
              aria-hidden
            >
              <rect x="-152" y="-50" width="10" height="100" rx="2" fill="#c8342a" />
              {[-42, -30, -18, -6, 6, 18, 30, 42].map((y) => (
                <rect key={y} x="-158" y={y - 3.5} width="10" height="7" rx="1.5" fill="#f1c21b" />
              ))}
              <rect x="-140" y="-22" width="28" height="44" rx="3" fill="#e0561f" />
              <rect x="-112" y="-3" width="22" height="6" fill="#2b2b2b" />
              {[-1, 1].map((sd) => (
                <g key={sd}>
                  <rect x="-88" y={sd > 0 ? 20 : -38} width="34" height="18" rx="4" fill="#111" />
                  <rect x="-88" y={sd > 0 ? 39 : -57} width="34" height="16" rx="4" fill="#1b1b1b" />
                  <rect x="-26" y={sd > 0 ? 22 : -34} width="22" height="12" rx="3" fill="#111" />
                </g>
              ))}
              <rect x="-90" y="-20" width="88" height="40" rx="9" fill="#aabf12" />
              <rect x="-28" y="-15" width="27" height="30" rx="7" fill="#c2d63a" />
              <rect x="-82" y="-22" width="40" height="44" rx="7" fill="#f6f6f2" />
              <circle cx="-76" cy="-16" r="3" fill="#ff9a1a" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
