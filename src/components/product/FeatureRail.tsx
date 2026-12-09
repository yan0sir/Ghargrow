"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** Horizontal, swipeable rail of feature cards with snap points and previous / next buttons. */
type Item = { key: string; title: string; body: string; image: string };

export function FeatureRail({ items, olive, labels, title }: { items: Item[]; olive: string; labels: { prev: string; next: string }; title: string }) {
  const rail = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const track = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const tractor = useRef<SVGSVGElement>(null);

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
      const start = x < 4,
        end = x > max - 4;
      setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
      // field scrollbar, written straight to the DOM (no re-render): the tractor starts at the far left and
      // drives to the far right as the rail scrolls; the sown trail runs from the start up to it
      const t = track.current,
        tr = tractor.current;
      if (t && tr && trail.current) {
        const p = max > 0 ? Math.min(1, x / max) : 0;
        const tw = tr.getBoundingClientRect().width;
        const head = tw + p * (t.clientWidth - tw);
        const rtl = getComputedStyle(el).direction === "rtl";
        tr.style.transform = `translate3d(${(rtl ? -1 : 1) * (head - tw)}px, -50%, 0)${rtl ? " scaleX(-1)" : ""}`;
        trail.current.style.width = `${head - tw * 0.95}px`;
      }
    };
    // mouse wheel / trackpad: vertical scrolling moves the rail sideways until it reaches an end
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const max = el.scrollWidth - el.clientWidth;
      const x = Math.abs(el.scrollLeft);
      if ((d > 0 && x >= max - 2) || (d < 0 && x <= 2)) return; // let the page carry on
      e.preventDefault();
      const rtl = getComputedStyle(el).direction === "rtl";
      // snapping fights small wheel steps (the rail stutters), so free-scroll while the wheel turns and snap when it stops
      el.style.scrollSnapType = "none";
      el.scrollLeft += d * (rtl ? -1 : 1);
      window.clearTimeout(snapT);
      snapT = window.setTimeout(() => (el.style.scrollSnapType = ""), 180);
    };
    let snapT = 0;
    // drag with the mouse to scroll
    let down = false,
      sx = 0,
      sl = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      down = true;
      sx = e.clientX;
      sl = el.scrollLeft;
      el.style.scrollSnapType = "none";
      el.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (down) el.scrollLeft = sl - (e.clientX - sx);
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      el.style.cursor = "";
      el.style.scrollSnapType = "";
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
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

  // click or drag on the scrollbar track to jump there
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointermove" && !e.buttons) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    const el = rail.current!;
    const r = track.current!.getBoundingClientRect();
    const rtl = getComputedStyle(el).direction === "rtl";
    let f = (e.clientX - r.left) / r.width;
    if (rtl) f = 1 - f;
    const max = el.scrollWidth - el.clientWidth;
    const tw = (tractor.current?.getBoundingClientRect().width ?? 0) / r.width;
    const pos = Math.min(1, Math.max(0, (f - tw / 2) / (1 - tw || 1))) * max;
    el.style.scrollSnapType = "none";
    el.scrollLeft = rtl ? -pos : pos;
  };
  const endScrub = () => rail.current && (rail.current.style.scrollSnapType = "");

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
      <div className="min-w-0 md:col-span-8">
      <ul
        ref={rail}
        data-lenis-prevent-wheel
        className="no-scrollbar -ms-7 flex cursor-grab snap-x snap-mandatory overflow-x-auto overscroll-x-contain select-none"
      >
        {items.map((f, i) => (
          <li key={f.key} className={`w-[min(78vw,320px)] shrink-0 md:w-1/3 snap-start px-7 pb-8 ${i ? "border-s border-ink-900/15" : ""}`}>
            <div className="relative aspect-square overflow-hidden rounded-[3px] bg-sand-200">
              <Image src={f.image} alt="" fill sizes="320px" draggable={false} className="object-cover" />
            </div>
            <h3 className="mt-6 text-[20px] leading-tight text-ink-900">{f.title}</h3>
            <p className="mt-3 text-[16px] leading-[1.45] text-pretty text-ink-900/70">{f.body}</p>
          </li>
        ))}
      </ul>
      {/* scrollbar as a field: a tractor drives to the scroll position, the sown rows trail behind it; click or drag to scroll */}
      <div
        ref={track}
        role="presentation"
        onPointerDown={scrub}
        onPointerMove={scrub}
        onPointerUp={endScrub}
        onPointerCancel={endScrub}
        className="relative mt-4 h-9 cursor-pointer touch-none"
      >
        {/* unsown field */}
        <div className="absolute inset-x-0 top-1/2 h-5 -translate-y-1/2 rounded-[3px] bg-[#6b5437]" />
        {/* sown trail: dark furrows with pale seed lines, from the start up to the tractor */}
        <div
          ref={trail}
          className="absolute start-0 top-1/2 h-5 -translate-y-1/2 rounded-s-[3px]"
          style={{
            width: 0,
            background: "repeating-linear-gradient(to bottom, #2f2416 0 2px, #4a3a26 2px 3.5px, #8f7a58 3.5px 4.5px, #4a3a26 4.5px 5px)",
          }}
        />
        <svg
          ref={tractor}
          viewBox="-160 -60 166 120"
          className="pointer-events-none absolute start-0 top-1/2 h-9 w-auto will-change-transform"
          style={{ transform: "translate3d(0, -50%, 0)" }}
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
  );
}
