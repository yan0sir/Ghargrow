"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** Horizontal, swipeable rail of feature cards with snap points and previous / next buttons. */
type Item = { key: string; title: string; body: string; image: string };

export function FeatureRail({ items, olive, labels }: { items: Item[]; olive: string; labels: { prev: string; next: string } }) {
  const rail = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = rail.current!;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const x = Math.abs(el.scrollLeft); // RTL scrolls negative
      setEdge({ start: x < 4, end: x > max - 4 });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const go = (dir: 1 | -1) => {
    const el = rail.current!;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 24 : el.clientWidth * 0.8;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * step * (rtl ? -1 : 1), behavior: "smooth" });
  };

  const btn = "grid size-12 place-items-center rounded-full border transition disabled:opacity-30";
  return (
    <div>
      <div className="flex justify-end gap-2">
        <button type="button" aria-label={labels.prev} disabled={edge.start} onClick={() => go(-1)} className={btn} style={{ borderColor: olive, color: olive }}>
          <span aria-hidden className="rtl:rotate-180">←</span>
        </button>
        <button type="button" aria-label={labels.next} disabled={edge.end} onClick={() => go(1)} className={btn} style={{ background: olive, borderColor: olive, color: "#f6f3ee" }}>
          <span aria-hidden className="rtl:rotate-180">→</span>
        </button>
      </div>
      <ul
        ref={rail}
        data-lenis-prevent-wheel
        className="no-scrollbar -mx-[var(--gutter)] mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] pt-2 pb-14"
      >
        {items.map((f) => (
          <li key={f.key} className="w-[min(82vw,380px)] shrink-0 snap-start">
            <article className="group flex h-full flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_1px_0_rgba(20,20,15,0.06),0_18px_40px_-24px_rgba(40,50,20,0.35)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_1px_0_rgba(20,20,15,0.06),0_28px_50px_-24px_rgba(40,50,20,0.45)]">
              <div className="relative aspect-[16/11] overflow-hidden bg-[#f4f4f1] md:aspect-auto md:h-[min(30svh,260px)]">
                <Image src={f.image} alt="" fill sizes="380px" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
              </div>
              <div className="flex flex-1 flex-col px-6 pt-6 pb-7">
                <h3 className="text-[20px] leading-[1.2] font-medium text-balance" style={{ color: olive }}>{f.title}</h3>
                <p className="mt-3 line-clamp-3 text-[15px] leading-[1.6] text-pretty text-ink-900/75">{f.body}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
