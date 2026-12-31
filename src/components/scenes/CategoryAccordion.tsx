"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { categories, products } from "@/content/catalog";
import { href } from "@/lib/i18n";
import { IconArrow } from "@/components/ui/Icons";

/** the product that stands for each category, turning in its own surroundings (scripts/claas/field_turn.py, public/tt/field) */
const LEAD: Record<string, string> = {
  "tractors-machinery": "claas-axion-820",
  irrigation: "western-center-pivot",
  "bale-handling": "arcusin-autostack-xp",
  "seeds-fertilizers": "alfalfa-seeds",
};
const STEP = 0.8; // scroll per category, in screen heights

/**
 * Product categories as an accordion (after the "core categories" block on registix.com): the category names
 * on one side, the open one shows its description; beside it a square stage where that category's machine turns
 * on its turntable. The section is one screen tall and pinned: scrolling moves to the next category, which slides
 * in from below (or from above when scrolling back) while the old one leaves the other way. Picking a category scrolls to its place.
 */
export function CategoryAccordion() {
  const { lang, d, lenis } = useSite();
  const root = useRef<HTMLElement>(null);
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const [on, setOn] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [seen, setSeen] = useState(false);
  const n = categories.length;
  const onRef = useRef(0);

  // the scroll position picks the category
  useEffect(() => {
    const el = root.current!;
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      setSeen(r.top < innerHeight && r.bottom > 0);
      const k = Math.max(0, Math.min(n - 1, Math.floor(-r.top / (innerHeight * STEP) + 0.5)));
      if (k !== onRef.current) {
        setPrev(onRef.current);
        onRef.current = k;
        setOn(k);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [n]);

  const go = (i: number) => {
    const top = root.current!.getBoundingClientRect().top + scrollY + i * innerHeight * STEP;
    const l = lenis.current;
    if (l) l.scrollTo(top, { duration: 1.1, force: true });
    else window.scrollTo({ top, behavior: "smooth" });
  };

  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      if (seen && i === on) v.play().catch(() => {});
      else v.pause();
    });
  }, [on, seen]);

  // to the page with every product
  const allProducts = (
    <Link
      href={href("/products", lang)}
      className="group inline-flex h-10 shrink-0 items-center gap-2 bg-green-700 px-4 text-[14px] font-medium text-white transition-colors hover:bg-green-800 md:h-11 md:px-5"
    >
      {d.cta.allProducts}
      <IconArrow className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
    </Link>
  );

  // categories before the open one wait above the stage and later ones below, so scrolling down brings the next one
  // up from below and scrolling back up brings it down from above (only the one leaving and the one arriving move,
  // edge to edge, so nothing shows between them)
  const slot = (i: number) =>
    `${i === on ? "translate-y-0 z-10" : i < on ? "-translate-y-[99.7%] z-0" : "translate-y-[99.7%] z-0"} ${i === on || i === prev ? "" : "transition-none!"}`;

  return (
    <section ref={root} className="relative bg-sand-50" style={{ height: `calc(100svh + ${(n - 1) * STEP * 100}svh)` }}>
      <div className="wrap sticky top-0 flex h-svh flex-col pt-[var(--below-nav)] pb-5 md:pb-[4svh]">
        <div className="grid min-h-0 flex-1 content-start gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:content-stretch md:gap-0">
          {/* the categories */}
          <div className="order-2 flex min-h-0 flex-col justify-center md:order-none md:pe-[clamp(32px,4vw,64px)]">
            <div className="mb-8 hidden items-end justify-between gap-6 md:flex">
              <h2 className="h2">{d.products.title}</h2>
              {allProducts}
            </div>
            <nav aria-label={d.products.title} className="flex flex-col">
              {categories.map((c, i) => {
                const open = i === on;
                return (
                  <div key={c.slug} className="border-b border-ink-900/10 py-2.5 first:pt-0 md:py-4">
                    <button
                      type="button"
                      id={`cat-tab-${i}`}
                      aria-expanded={open}
                      aria-controls={`cat-panel-${i}`}
                      onClick={() => go(i)}
                      className={`h3 w-full cursor-pointer text-start transition-opacity duration-300 ${open ? "text-ink-900 opacity-100" : "text-ink-900 opacity-25 hover:opacity-60"}`}
                    >
                      {c.title[lang]}
                    </button>
                    <div
                      id={`cat-panel-${i}`}
                      role="region"
                      aria-labelledby={`cat-tab-${i}`}
                      className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.625,.05,0,1)] ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-md pt-2 text-[14px] leading-relaxed text-ink-700 md:pt-3 md:text-[15px]">{c.intro[lang]}</p>
                        <Link
                          href={href(`/products/${c.slug}`, lang)}
                          tabIndex={open ? 0 : -1}
                          className="group mt-3 inline-flex h-10 md:mt-5 md:h-11 items-center gap-3 border border-ink-900/80 px-5 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white"
                        >
                          {d.cta.explore}
                          <IconArrow className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>

          {/* the stage */}
          <div className="relative order-1 flex min-h-0 flex-col md:order-none md:items-end md:justify-center">
            <div className="mb-4 flex items-end justify-between gap-4 md:hidden">
              <h2 className="h2">{d.products.title}</h2>
              {allProducts}
            </div>
            <div className="relative mx-auto aspect-square w-[min(100%,38svh)] rounded-card border border-ink-900/15 bg-[#56743a] md:mx-0 md:w-[min(52vw,calc(100svh-var(--below-nav)-4svh-24px))]">
              <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
                {categories.map((c, i) => {
                  const slug = LEAD[c.slug];
                  return (
                    <div key={c.slug} aria-hidden={i !== on} className={`absolute inset-0 transition-transform duration-[600ms] ease-[cubic-bezier(.625,.05,0,1)] ${slot(i)}`}>
                      <video
                        ref={(e) => {
                          vids.current[i] = e;
                        }}
                        src={`/tt/field/${slug}.mp4`}
                        poster={`/tt/field/${slug}.webp`}
                        muted
                        loop
                        playsInline
                        preload={i === 0 ? "auto" : "metadata"}
                        aria-label={c.title[lang]}
                        className="absolute inset-0 size-full object-cover"
                      />
                    </div>
                  );
                })}
              </div>
              {/* green dots centred on the corners, half in and half out */}
              {["-start-[7px] -top-[7px]", "-end-[7px] -top-[7px]", "-start-[7px] -bottom-[7px]", "-end-[7px] -bottom-[7px]"].map((p) => (
                <span key={p} aria-hidden className={`absolute z-20 size-3 rounded-full bg-green-700 ${p}`} />
              ))}
              <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-2/5 rounded-b-[inherit] bg-linear-to-t from-ink-900/80 to-transparent" />
              {/* what's in it */}
              <ul key={on} className="absolute inset-x-4 bottom-3 z-20 flex animate-[fade_.45s_ease] flex-wrap justify-center gap-x-4 gap-y-0.5 font-mono text-[11px] text-sand-50 md:inset-x-8 md:bottom-6 md:text-[13px]">
                {products
                  .filter((p) => p.category === categories[on].slug)
                  .map((p) => (
                    <li key={p.slug}>
                      <Link href={href(`/products/${p.category}/${p.slug}`, lang)} className="underline-offset-4 hover:underline">
                        {p.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
