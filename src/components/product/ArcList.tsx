"use client";

import Image from "next/image";
import { useState } from "react";

/* Arc list: titles turn along an arc beside an image preview; picking one turns the arc until it faces the image. */
type Item = { key: string; title: string; stat: string; body: string; image: string };

const STEP = 14; // degrees between titles on the rim

export function ArcList({ items, accent }: { items: Item[]; accent: string }) {
  const [active, setActive] = useState(0);
  const turn = -active * STEP;
  const cur = items[active];

  return (
    <div dir="ltr" className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      {/* tyre + titles */}
      <div className="relative h-[440px] overflow-hidden md:h-[560px]">
        <div className="absolute top-1/2 left-0 size-[520px] -translate-x-[62%] -translate-y-1/2 [--r:260px] md:size-[680px] md:[--r:340px]">
          {/* the arc the titles ride on */}
          <svg viewBox="-100 -100 200 200" className="absolute inset-0 size-full opacity-25" aria-hidden>
            <circle r="99.5" fill="none" stroke="currentColor" strokeWidth=".4" />
          </svg>
          {/* titles on the rim, they roll with the tyre */}
          <ul className="absolute inset-0 transition-transform duration-[900ms] ease-[cubic-bezier(.3,.7,.2,1)]" style={{ transform: `rotate(${turn}deg)` }}>
            {items.map((it, i) => {
              const on = i === active;
              return (
                <li key={it.key} className="absolute top-1/2 left-1/2 origin-left" style={{ transform: `rotate(${i * STEP}deg)` }}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    onMouseEnter={() => setActive(i)}
                    aria-pressed={on}
                    className="block origin-left -translate-y-1/2 whitespace-nowrap ps-[calc(var(--r)+24px)] text-start transition-[opacity,color] duration-500"
                    style={{ opacity: on ? 1 : 0.35, color: on ? accent : "currentColor" }}
                  >
                    <span className="text-[clamp(26px,3vw,44px)] leading-none font-medium tracking-[-0.02em]">{it.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* preview */}
      <div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[8px]">
          {items.map((it, i) => (
            <Image key={it.key} src={it.image} alt="" fill sizes="(max-width:768px) 92vw, 44vw" className={`object-cover transition-opacity duration-700 ${i === active ? "opacity-100" : "opacity-0"}`} />
          ))}
        </div>
        <div key={active} className="mt-5 flex items-baseline justify-between gap-4 border-b border-sand-50/25 pb-4">
          <p className="text-[20px] font-medium">{cur.title}</p>
          <p className="text-[20px] font-medium" style={{ color: accent }}>{cur.stat}</p>
        </div>
        <p key={`b${active}`} className="mt-4 min-h-[3em] text-[15px] leading-[1.5] text-sand-50/85">{cur.body}</p>
      </div>
    </div>
  );
}
