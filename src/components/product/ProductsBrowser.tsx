"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconArrow } from "@/components/ui/Icons";
import type { CarouselItem } from "./CategoryCarousel";

export type BrowserCategory = { slug: string; num: string; title: string; intro: string; href: string; items: CarouselItem[] };

/**
 * The /products page: the homepage "Products" block (category copy beside a white stage with green corners),
 * reworked to browse products. Tags on top pick the category; under its copy the category's products are
 * listed by name; the stage shows two products at a time on their turntables, with arrows underneath to step
 * through them. Picking a name brings it onto the stage.
 */
export function ProductsBrowser({ cats, title, explore, view, prev, next }: { cats: BrowserCategory[]; title: string; explore: string; view: string; prev: string; next: string }) {
  const [cat, setCat] = useState(0);
  const [at, setAt] = useState(0);
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const c = cats[cat];
  const items = c.items;
  const last = Math.max(0, items.length - 2);
  const show = (i: number) => setAt(Math.max(0, Math.min(last, i)));

  // only the two on the stage play
  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      if (i === at || i === at + 1) v.play().catch(() => {});
      else v.pause();
    });
  }, [at, cat]);

  return (
    <section className="bg-sand-50">
      <div className="wrap pt-[120px] pb-16 md:pb-24">
        {/* category tags */}
        <nav aria-label={title} className="flex flex-wrap gap-2">
          {cats.map((k, i) => (
            <button
              key={k.slug}
              type="button"
              aria-pressed={i === cat}
              onClick={() => {
                setCat(i);
                setAt(0);
                vids.current = [];
              }}
              className={`cursor-pointer border px-4 py-2 text-sm transition-colors ${i === cat ? "border-ink-900 bg-ink-900 text-white" : "border-ink-900/20 text-ink-900 hover:border-ink-900"}`}
            >
              {k.num} {k.title}
            </button>
          ))}
        </nav>

        <div className="mt-8 grid gap-10 md:mt-10 md:grid-cols-[minmax(0,1fr)_auto] md:gap-0">
          {/* the category and its products */}
          <div className="md:pe-[clamp(32px,4vw,64px)]">
            <h1 className="h2">{title}</h1>
            <div key={c.slug} className="mt-8 animate-[fade_.45s_ease] border-b border-ink-900/10 pb-6">
              <p className="h3 text-ink-900">{c.title}</p>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-700">{c.intro}</p>
              <Link
                href={c.href}
                className="group mt-5 inline-flex h-11 items-center gap-3 border border-ink-900/80 px-5 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white"
              >
                {explore}
                <IconArrow className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </Link>
            </div>
            <ul key={`l-${c.slug}`} className="animate-[fade_.45s_ease]">
              {items.map((p, i) => {
                const on = i === at || i === at + 1;
                return (
                  <li key={p.href} className="border-b border-ink-900/10">
                    <button
                      type="button"
                      onClick={() => show(i === items.length - 1 ? i - 1 : i)}
                      className={`flex w-full cursor-pointer items-baseline justify-between gap-4 py-3 text-start transition-opacity duration-300 md:py-3.5 ${on ? "opacity-100" : "opacity-30 hover:opacity-70"}`}
                    >
                      <span className="text-[20px] leading-tight tracking-[-0.01em] text-ink-900 md:text-[24px]">{p.name}</span>
                      <span className="font-mono text-[12px] text-ink-700">{p.type}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* the stage: two products at a time */}
          <div className="md:sticky md:top-[100px] md:self-start">
            <div className="relative w-full border border-ink-900/15 bg-white md:w-[min(54vw,calc((100svh-300px)*1.96))]">
              <div className="overflow-hidden">
                <div key={c.slug} dir="ltr" className="flex transition-transform duration-[700ms] ease-[cubic-bezier(.625,.05,0,1)]" style={{ transform: `translateX(${-at * 50}%)` }}>
                  {items.map((p, i) => (
                    <div key={p.href} className="relative aspect-[1/1.02] w-1/2 shrink-0">
                      <Link href={p.href} aria-label={p.name} tabIndex={i === at || i === at + 1 ? 0 : -1} className="group absolute inset-0 block">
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
                            preload={i < 2 ? "auto" : "metadata"}
                            className="absolute left-1/2 top-[4%] aspect-square w-[64%] -translate-x-1/2 object-contain"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.poster} alt="" loading="lazy" className="absolute left-1/2 top-[8%] aspect-square w-[52%] -translate-x-1/2 object-cover" />
                        )}
                        <div className="absolute inset-x-5 bottom-5 md:inset-x-7 md:bottom-7">
                          <p className="text-[18px] leading-tight text-ink-900 group-hover:text-green-700 md:text-[22px]">{p.name}</p>
                          <ul className="mt-3 flex flex-wrap gap-2">
                            {p.chips.slice(0, 3).map((t) => (
                              <li key={t} dir="auto" className="border border-ink-900/60 px-2 py-0.5 font-mono text-[11px] text-ink-900 md:text-[12px]">
                                {t}
                              </li>
                            ))}
                          </ul>
                          <span className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-green-700 md:text-[14px]">
                            {view}
                            <IconArrow className="size-3.5 rtl:rotate-180" />
                          </span>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
              {/* a thin rule between the two */}
              <span aria-hidden className="pointer-events-none absolute inset-y-6 start-1/2 w-px bg-ink-900/10" />
              {/* green corner squares */}
              {["-start-[6px] -top-[6px]", "-end-[6px] -top-[6px]", "-start-[6px] -bottom-[6px]", "-end-[6px] -bottom-[6px]"].map((k) => (
                <span key={k} aria-hidden className={`absolute z-20 size-3 bg-green-700 ${k}`} />
              ))}
            </div>

            {/* arrows to step through the products */}
            <div className="mt-5 flex items-center justify-between">
              <p className="font-mono text-[13px] text-ink-700">
                {String(Math.min(at + 1, items.length)).padStart(2, "0")}–{String(Math.min(at + 2, items.length)).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
              </p>
              <div className="flex gap-2">
                {[
                  { label: prev, to: at - 1, flip: true },
                  { label: next, to: at + 1, flip: false },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    aria-label={b.label}
                    disabled={b.to < 0 || b.to > last}
                    onClick={() => show(b.to)}
                    className="grid size-12 cursor-pointer place-items-center border border-ink-900/80 text-ink-900 transition-colors hover:bg-ink-900 hover:text-white disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-ink-900"
                  >
                    <IconArrow className={`size-4 ${b.flip ? "rotate-180 rtl:rotate-0" : "rtl:rotate-180"}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
