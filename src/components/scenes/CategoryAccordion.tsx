"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { categories, products } from "@/content/catalog";
import { href } from "@/lib/i18n";
import { IconArrow } from "@/components/ui/Icons";

/** the turntable that stands for each category (rendered in Blender, public/tt) */
const LEAD: Record<string, string> = {
  "tractors-machinery": "claas-axion-820",
  irrigation: "western-center-pivot",
  "bale-handling": "arcusin-autostack-xp",
  "seeds-fertilizers": "alfalfa-seeds",
};
const AUTO = 7000;

/**
 * Product categories as an accordion (after the "core categories" block on registix.com): the category names
 * on one side, the open one shows its description; beside it a square stage where that category's machine turns
 * on its turntable. A new category slides up from below while the old one leaves upwards. It moves on by itself
 * every few seconds while on screen, until someone picks a category or uses the arrows.
 */
export function CategoryAccordion() {
  const { lang, d } = useSite();
  const root = useRef<HTMLElement>(null);
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  const [on, setOn] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);
  const [seen, setSeen] = useState(false);
  const n = categories.length;

  const go = (i: number, user = false) => {
    const k = (i + n) % n;
    if (user) setAuto(false);
    if (k === on) return;
    setPrev(on);
    setOn(k);
  };

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      if (seen && (i === on || i === prev)) v.play().catch(() => {});
      else v.pause();
    });
    if (!seen || !auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(on + 1), AUTO);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, prev, seen, auto]);

  const slot = (i: number) =>
    i === on ? "translate-y-0 z-10" : i === prev ? "-translate-y-[120%] z-0" : "translate-y-[120%] z-0 transition-none!";

  return (
    <section ref={root} className="bg-sand-50">
      <div className="wrap section-y">
        <div className="grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-0">
          {/* the categories */}
          <div className="order-2 flex flex-col justify-center md:order-none md:pe-[clamp(24px,4vw,64px)]">
            <h2 className="h2 mb-10 hidden md:block">{d.products.title}</h2>
            <nav aria-label={d.products.title} className="flex flex-col">
              {categories.map((c, i) => {
                const open = i === on;
                return (
                  <div key={c.slug} className="border-b border-ink-900/10 py-4 first:pt-0">
                    <button
                      type="button"
                      id={`cat-tab-${i}`}
                      aria-expanded={open}
                      aria-controls={`cat-panel-${i}`}
                      onClick={() => go(i, true)}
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
                        <p className="max-w-md pt-3 text-[15px] leading-relaxed text-ink-700">{c.intro[lang]}</p>
                        <Link
                          href={href(`/products/${c.slug}`, lang)}
                          tabIndex={open ? 0 : -1}
                          className="group mt-5 inline-flex h-11 items-center gap-3 border border-ink-900/80 px-5 text-[14px] font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white"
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
          <div className="relative order-1 md:order-none">
            <h2 className="h2 mb-6 md:hidden">{d.products.title}</h2>
            <div className="relative aspect-square w-full border border-ink-900/15 bg-white">
              <div className="absolute inset-0 overflow-hidden">
                {categories.map((c, i) => {
                  const slug = LEAD[c.slug];
                  return (
                    <div key={c.slug} aria-hidden={i !== on} className={`absolute inset-0 transition-transform duration-[600ms] ease-[cubic-bezier(.625,.05,0,1)] ${slot(i)}`}>
                      <video
                        ref={(e) => {
                          vids.current[i] = e;
                        }}
                        src={`/tt/${slug}.mp4`}
                        poster={`/tt/${slug}.webp`}
                        muted
                        loop
                        playsInline
                        preload={i === 0 ? "auto" : "metadata"}
                        aria-label={c.title[lang]}
                        className="absolute inset-x-0 top-0 h-[80%] w-full object-contain"
                      />
                    </div>
                  );
                })}
              </div>
              {/* green corner squares */}
              {["-start-[6px] -top-[6px]", "-end-[6px] -top-[6px]", "-start-[6px] -bottom-[6px]", "-end-[6px] -bottom-[6px]"].map((p) => (
                <span key={p} aria-hidden className={`absolute z-20 size-3 bg-green-700 ${p}`} />
              ))}
              {/* what's in it */}
              <ul key={on} className="absolute start-5 bottom-5 z-20 flex max-w-[calc(100%-140px)] animate-[fade_.45s_ease] flex-wrap gap-x-4 gap-y-1 font-mono text-[12px] text-ink-700 md:start-8 md:bottom-8 md:max-w-[calc(100%-180px)] md:text-[13px]">
                {products
                  .filter((p) => p.category === categories[on].slug)
                  .map((p) => (
                    <li key={p.slug}>
                      <Link href={href(`/products/${p.category}/${p.slug}`, lang)} className="hover:text-green-700">
                        {p.name}
                      </Link>
                    </li>
                  ))}
              </ul>
              {/* arrows */}
              <div className="absolute end-5 bottom-5 z-20 flex md:end-8 md:bottom-8">
                {[-1, 1].map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={s < 0 ? "Previous" : "Next"}
                    onClick={() => go(on + s, true)}
                    className="-ms-px grid size-11 cursor-pointer place-items-center border border-ink-900/20 text-ink-900 transition-colors hover:z-10 hover:border-ink-900 md:size-12"
                  >
                    <IconArrow className={`size-4 ${s < 0 ? "rotate-180" : ""} rtl:-scale-x-100`} />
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
