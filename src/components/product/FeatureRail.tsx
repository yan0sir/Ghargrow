"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** Horizontal, swipeable rail of feature cards with snap points and previous / next buttons. */
type Item = { key: string; title: string; body: string; image: string };

export function FeatureRail({ items, olive, labels, title }: { items: Item[]; olive: string; labels: { prev: string; next: string }; title: string }) {
  const rail = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = rail.current!;
    const update = () => {
      // end padding so the furthest scroll lands exactly on a card edge (no half-cut card at the end)
      const card = el.querySelector("li");
      if (window.matchMedia("(min-width: 768px)").matches) el.style.paddingInlineEnd = "0px"; // 3 cards fill it exactly
      else if (card) {
        const w = card.getBoundingClientRect().width;
        const view = el.clientWidth;
        el.style.paddingInlineEnd = `${Math.max(0, view - Math.floor(view / w) * w)}px`;
      }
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
    const step = card ? card.getBoundingClientRect().width : el.clientWidth * 0.8;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * step * (rtl ? -1 : 1), behavior: "smooth" });
  };

  const btn = "grid size-12 place-items-center rounded-full border transition-colors duration-300 disabled:cursor-default";
  // more to scroll that way: filled green; nothing left: outline only
  const arrow = (more: boolean) => (more ? { background: olive, borderColor: olive, color: "#f6f3ee" } : { background: "transparent", borderColor: olive, color: olive });
  return (
    // two columns: heading + arrows on the left, the scrolling items on the right
    <div className="grid gap-8 md:grid-cols-12 md:items-center md:gap-10">
      <div className="md:col-span-4">
        <h2 className="text-[clamp(30px,3.2vw,48px)] leading-[1.04] font-medium tracking-[-0.03em] text-balance" style={{ color: olive }}>
          {title}
        </h2>
        <div className="mt-8 flex gap-2">
          <button type="button" aria-label={labels.prev} disabled={edge.start} onClick={() => go(-1)} className={btn} style={arrow(!edge.start)}>
            <span aria-hidden className="rtl:rotate-180">←</span>
          </button>
          <button type="button" aria-label={labels.next} disabled={edge.end} onClick={() => go(1)} className={btn} style={arrow(!edge.end)}>
            <span aria-hidden className="rtl:rotate-180">→</span>
          </button>
        </div>
      </div>
      {/* Aftersales-style items: square photo, title and text below, thin rules between, no card box */}
      <ul
        ref={rail}
        data-lenis-prevent-wheel
        className="no-scrollbar -ms-7 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain border-b border-ink-900/15 md:col-span-8"
      >
        {items.map((f, i) => (
          <li key={f.key} className={`w-[min(78vw,320px)] shrink-0 md:w-1/3 snap-start px-7 pb-8 ${i ? "border-s border-ink-900/15" : ""}`}>
            <div className="relative aspect-square overflow-hidden rounded-[3px] bg-sand-200">
              <Image src={f.image} alt="" fill sizes="320px" className="object-cover" />
            </div>
            <h3 className="mt-6 text-[20px] leading-tight text-ink-900">{f.title}</h3>
            <p className="mt-3 line-clamp-3 text-[16px] leading-[1.45] text-pretty text-ink-900/70">{f.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
