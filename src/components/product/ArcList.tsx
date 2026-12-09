"use client";

import Image from "next/image";
import { useState } from "react";

/*
 * Arc list: an image preview on one side, the titles on the other, laid along an arc whose centre sits behind the image.
 * Picking a title turns the arc until that title is level beside the image; it gets a chevron and a short line under it.
 */
type Item = { key: string; title: string; stat: string; body: string; image: string };

const STEP = 13; // degrees between titles
const R = 460; // arc radius in px, centre to the left of the list

export function ArcList({ items, accent }: { items: Item[]; accent: string }) {
  const [active, setActive] = useState(0);
  const cur = items[active];

  return (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_380px_1fr] md:gap-12">
      <div aria-hidden className="hidden md:block" />
      <div className="relative mx-auto aspect-[4/5] w-full max-w-[380px] overflow-hidden rounded-[14px]">
        {items.map((it, i) => (
          <Image key={it.key} src={it.image} alt="" fill sizes="(max-width:768px) 92vw, 380px" className={`object-cover transition-opacity duration-700 ${i === active ? "opacity-100" : "opacity-0"}`} />
        ))}
      </div>

      <div dir="ltr" className="relative h-[420px] overflow-hidden md:h-[600px]">
        <ul>
          {items.map((it, i) => {
            const on = i === active;
            const a = (i - active) * STEP;
            return (
              <li
                key={it.key}
                className="absolute top-1/2 left-10 transition-[transform,opacity] duration-700 ease-[cubic-bezier(.3,.7,.2,1)]"
                style={{ transform: `translateY(-50%) rotate(${a}deg)`, transformOrigin: `-${R}px 50%`, opacity: Math.abs(i - active) > 2 ? 0 : 1 }}
              >
                <button type="button" onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} aria-pressed={on} className="relative block text-start">
                  <span aria-hidden className={`absolute top-[0.55em] -left-8 text-[20px] leading-none transition-opacity duration-500 ${on ? "opacity-80" : "opacity-0"}`}>›</span>
                  <span className="block text-[clamp(26px,2.6vw,40px)] leading-[1.05] font-medium tracking-[-0.02em] whitespace-nowrap transition-[color,opacity] duration-500" style={{ color: on ? accent : "currentColor", opacity: on ? 1 : 0.35 }}>
                    {it.title}
                  </span>
                  <span className={`block overflow-hidden text-[15px] transition-all duration-500 ${on ? "mt-2 max-h-10 opacity-80" : "max-h-0 opacity-0"}`}>{it.stat}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="sr-only" aria-live="polite">{cur.title}: {cur.body}</p>
    </div>
  );
}
