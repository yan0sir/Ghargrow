"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconArrow } from "@/components/ui/Icons";
import { AddButton } from "@/components/cart/Cart";

export type CarouselItem = {
  slug: string;
  href: string;
  name: string;
  type: string;
  summary: string;
  chips: string[];
  /** 360° turntable rendered in Blender on white (blended into the page with multiply) */
  video?: string;
  poster: string;
  /** a photo instead of a turntable */
  photo?: boolean;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const SMALL = 4; // grid units
const BIG = 12;

/**
 * Pinned product carousel (after the "core categories" section on registix.com/vendors). The section is tall;
 * a sticky frame stays on screen while the page scrolls. Products sit in a strip that slides sideways: the
 * one in the middle grows to fill the centre square and turns on its turntable, and the copy either side
 * switches to it. Each product holds for a moment before the next one slides in.
 */
export function CategoryCarousel({ items, view, rtl }: { items: CarouselItem[]; view: string; rtl: boolean }) {
  const root = useRef<HTMLElement>(null);
  const centre = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLAnchorElement | null)[]>([]);
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const n = items.length;

  useEffect(() => {
    const el = root.current;
    const box = centre.current;
    if (!el || !box) return;
    let raf = 0;
    let last = -1;
    const draw = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const travel = el.offsetHeight - window.innerHeight;
      const prog = travel > 0 ? clamp(-r.top / travel) : 0;
      // hold on each product, then slide to the next
      const raw = prog * (n - 1);
      const k = Math.min(n - 2, Math.floor(raw));
      const p = n < 2 ? 0 : k + smooth(0.3, 0.7, raw - k);
      const u = box.offsetWidth / BIG;
      const w = items.map((_, i) => u * (SMALL + (BIG - SMALL) * clamp(1 - Math.abs(p - i))));
      const mid: number[] = [];
      let x = 0;
      for (const s of w) {
        mid.push(x + s / 2);
        x += s;
      }
      const a = Math.floor(p);
      const c = a >= n - 1 ? mid[n - 1] : mid[a] + (mid[a + 1] - mid[a]) * (p - a);
      const dir = rtl ? -1 : 1;
      cells.current.forEach((cell, i) => {
        if (!cell) return;
        cell.style.width = cell.style.height = `${w[i]}px`;
        cell.style.transform = `translate(${dir * (mid[i] - c) - w[i] / 2}px, -50%)`;
        const v = vids.current[i];
        const near = Math.abs(p - i) < 2.2;
        if (v) {
          if (near && v.paused) v.play().catch(() => {});
          else if (!near && !v.paused) v.pause();
        }
      });
      const now = Math.round(p);
      if (now !== last) {
        last = now;
        setActive(now);
      }
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [items, n, rtl]);

  const it = items[active] ?? items[0];
  const jump = (i: number) => {
    const el = root.current;
    if (!el || n < 2) return;
    const travel = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + (travel * i) / (n - 1);
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <section ref={root} className="relative bg-sand-50" style={{ height: `calc(100svh + ${(n - 1) * 80}svh)` }}>
      <div className="sticky top-0 flex h-svh items-center overflow-hidden bg-sand-50 pt-[var(--below-nav)] pb-[clamp(20px,4svh,40px)]">
        <div className="wrap">
          <div className="relative grid grid-cols-1 items-end overflow-hidden rounded-card border border-ink-900/10 md:grid-cols-[1fr_calc(var(--cu)*12)_1fr] [--cu:min(7vw,3.9svh)] md:[--cu:min(4.1667vw,6.4svh)]">
            {(["start-0 top-0 rounded-ss-card border-s border-t", "end-0 top-0 rounded-se-card border-e border-t", "start-0 bottom-0 rounded-es-card border-s border-b", "end-0 bottom-0 rounded-ee-card border-e border-b"] as const).map((c) => (
              <span key={c} aria-hidden className={`pointer-events-none absolute size-[calc(var(--cu)*0.6)] border-ink-900 ${c}`} />
            ))}

            {/* the product's name and summary */}
            <div className="relative z-10 order-2 px-5 pt-5 md:order-none md:px-[calc(var(--cu)*0.5)] md:pb-[calc(var(--cu)*0.5)]">
              <div key={active} className="animate-[fade_.45s_ease] space-y-3">
                <h3 className="h3 text-ink-900">{it.name}</h3>
                <p className="line-clamp-3 max-w-sm text-[15px] leading-relaxed text-ink-700">{it.summary}</p>
              </div>
            </div>

            {/* the strip; the middle square holds the active product */}
            <div ref={centre} className="relative order-1 mx-auto aspect-square w-[calc(var(--cu)*12)] md:order-none">
              <div className="absolute inset-y-0 start-1/2" dir="ltr">
                {items.map((p, i) => (
                  <Link
                    key={p.href}
                    href={p.href}
                    ref={(e) => {
                      cells.current[i] = e;
                    }}
                    aria-label={p.name}
                    tabIndex={i === active ? 0 : -1}
                    onClick={(e) => {
                      if (i !== active) {
                        e.preventDefault();
                        jump(i);
                      }
                    }}
                    className={`absolute top-1/2 left-0 block overflow-hidden will-change-transform ${p.video ? "mix-blend-multiply" : ""}`}
                    style={{ width: `calc(var(--cu)*${SMALL})`, height: `calc(var(--cu)*${SMALL})` }}
                  >
                    {p.video ? (
                      <video
                        ref={(e) => {
                          vids.current[i] = e;
                        }}
                        src={p.video}
                        poster={p.poster}
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="absolute inset-0 size-full object-contain"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.poster} alt="" loading="lazy" className="absolute inset-x-[14%] top-[10%] h-[66%] w-[72%] object-cover" />
                    )}
                  </Link>
                ))}
              </div>
              <p key={active} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--cu)*0.5)] z-10 animate-[fade_.45s_ease] text-center font-display text-xl text-ink-900 md:text-2xl">
                {it.type}
              </p>
            </div>

            {/* key figures and the way in */}
            <div className="relative z-10 order-3 flex flex-col items-start gap-5 px-5 pt-4 pb-5 md:order-none md:self-start md:px-[calc(var(--cu)*0.5)] md:pt-[calc(var(--cu)*0.5)]">
              <ul key={active} className="flex animate-[fade_.45s_ease] flex-wrap gap-[11px]">
                {it.chips.map((c) => (
                  <li key={c} dir="auto" className="rounded-md border border-ink-900/70 px-[11px] py-[3px] font-mono text-[13px] leading-normal text-ink-900 md:text-[15px]">
                    {c}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
              <Link href={it.href} className="group inline-flex h-12 items-center gap-3 whitespace-nowrap bg-green-700 px-6 text-[15px] font-medium tracking-tight text-white transition-colors hover:bg-green-800">
                {view}
                <IconArrow className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </Link>
              <AddButton key={it.slug} slug={it.slug} />
              </div>
            </div>

            {/* where you are */}
            <div className="absolute end-[calc(var(--cu)*0.5)] bottom-[calc(var(--cu)*0.5)] z-10 hidden font-mono text-sm text-ink-400 md:block" aria-hidden>
              {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
