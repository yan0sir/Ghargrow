"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/*
 * "What we stand for" as a deck: each value is a large card that sticks near the top of the screen,
 * and the next card slides up over it. The cards underneath sink back (scale down, dim) as they are covered,
 * so scrolling feels like dealing a hand. The photo in each card leans toward the pointer.
 * Without motion the cards simply stack in the page.
 */
export type ValueCard = { title: string; body: string; image: string };

const TONES = [
  { bg: "#1f3a07", fg: "#f1eee9", sub: "rgba(241,238,233,.78)", line: "rgba(241,238,233,.18)" },
  { bg: "#d8c58e", fg: "#14140f", sub: "rgba(20,20,15,.72)", line: "rgba(20,20,15,.15)" },
  { bg: "#14140f", fg: "#f1eee9", sub: "rgba(241,238,233,.72)", line: "rgba(241,238,233,.16)" },
];

export function ValueDeck({ title, items }: { title: string; items: ValueCard[] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      if (document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const cards = gsap.utils.toArray<HTMLElement>("[data-card]", el);
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        // while the next card travels up over this one, this one sinks back
        gsap.to(card.querySelector("[data-face]"), {
          scale: 0.92,
          filter: "brightness(.55)",
          ease: "none",
          scrollTrigger: { trigger: next, start: "top bottom", end: "top 20%", scrub: true },
        });
      });
      // pointer lean on the photos
      const off = cards.map((card) => {
        const img = card.querySelector<HTMLElement>("[data-lean]")!;
        const qx = gsap.quickTo(img, "x", { duration: 0.8, ease: "power3.out" });
        const qy = gsap.quickTo(img, "y", { duration: 0.8, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          qx(((e.clientX - r.left) / r.width - 0.5) * -24);
          qy(((e.clientY - r.top) / r.height - 0.5) * -24);
        };
        const leave = () => (qx(0), qy(0));
        card.addEventListener("pointermove", move);
        card.addEventListener("pointerleave", leave);
        return () => {
          card.removeEventListener("pointermove", move);
          card.removeEventListener("pointerleave", leave);
        };
      });
      return () => off.forEach((f) => f());
    },
    { scope: root },
  );

  return (
    <div ref={root}>
      <h2 className="max-w-[14ch] text-[clamp(36px,4.6vw,72px)] leading-[1.02] font-medium tracking-[-0.035em] text-balance text-ink-900">{title}</h2>
      <ul className="mt-12 md:mt-16">
        {items.map((v, i) => {
          const t = TONES[i % TONES.length];
          return (
            <li key={v.title} data-card className="sticky mb-6 md:mb-10" style={{ top: `calc(96px + ${i * 22}px)` }}>
              <article data-face className="grid origin-top overflow-hidden md:h-[min(72svh,640px)] md:grid-cols-[1.1fr_1fr]" style={{ background: t.bg, color: t.fg }}>
                <div className="relative aspect-[4/3] overflow-hidden md:aspect-auto">
                  <div data-lean className="absolute -inset-6">
                    <Image src={v.image} alt="" fill sizes="(max-width:768px) 100vw, 55vw" className="object-cover" />
                  </div>
                </div>
                <div className="flex flex-col justify-between gap-12 p-7 md:p-12">
                  {/* a hairline per card, filled up to this card: how far into the deck you are */}
                  <div className="flex gap-1.5" aria-hidden>
                    {items.map((_, j) => (
                      <span key={j} className="h-[3px] w-10" style={{ background: j <= i ? t.fg : t.line }} />
                    ))}
                  </div>
                  <div>
                    <h3 className="text-[clamp(40px,5.4vw,80px)] leading-[0.95] font-medium tracking-[-0.04em]">{v.title}</h3>
                    <p className="mt-6 max-w-[420px] text-[18px] leading-[1.5]" style={{ color: t.sub }}>
                      {v.body}
                    </p>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
