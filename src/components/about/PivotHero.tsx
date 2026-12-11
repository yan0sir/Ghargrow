"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";

/*
 * About hero: an aerial of centre pivots in the desert. The picture starts sand-toned; as you scroll, the section
 * pins and a pivot arm sweeps a full turn around the middle circle, bringing the colour back behind it
 * (a conic mask that follows the arm). A small readout counts how much of the circle is watered.
 * Reduced motion / lite: the photo shows in full colour and the arm rests.
 */
const IMG = { src: "/media/img/pivot-circles.webp", w: 1800, h: 1350 };
// the middle circle in that photo: centre and radius as fractions of the image width/height
const CIRCLE = { x: 0.502, y: 0.533, r: 0.239 };

export function PivotHero({ title, body, watered }: { title: string; body: string; watered: string }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const pct = el.querySelector<HTMLElement>("[data-pct]")!;
      // place the pivot on the circle, following object-fit: cover
      const place = () => {
        const W = el.clientWidth,
          H = el.clientHeight;
        const s = Math.max(W / IMG.w, H / IMG.h);
        const iw = IMG.w * s,
          ih = IMG.h * s;
        el.style.setProperty("--cx", `${(W - iw) / 2 + CIRCLE.x * iw}px`);
        el.style.setProperty("--cy", `${(H - ih) / 2 + CIRCLE.y * ih}px`);
        el.style.setProperty("--r", `${CIRCLE.r * iw}px`);
      };
      place();
      const ro = new ResizeObserver(place);
      ro.observe(el);

      const still = document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const set = (a: number) => {
        el.style.setProperty("--a", `${a}deg`);
        pct.textContent = `${Math.round(a / 3.6)}%`;
      };
      if (still) {
        set(360);
        return () => ro.disconnect();
      }

      // load: the headline rises line by line, the copy and the readout follow
      const split = SplitText.create(el.querySelector("h1")!, { type: "lines", mask: "lines" });
      gsap.from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.1, ease: "expo.out", delay: 0.2 });
      gsap.from("[data-fade]", { opacity: 0, y: 16, duration: 1, stagger: 0.12, delay: 0.7 });

      // scroll: one full sweep while the section is pinned
      const st = { a: 0 };
      set(0);
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: "top top", end: "+=160%", pin: true, scrub: 0.8 } })
        .to(st, { a: 360, ease: "none", duration: 1, onUpdate: () => set(st.a) })
        .to("[data-hub]", { scale: 0.6, opacity: 0, duration: 0.12 }, 0.9);
      return () => {
        ro.disconnect();
        split.revert();
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} data-tone="dark" className="relative isolate h-svh min-h-[600px] overflow-hidden bg-[#8a6a4a] text-sand-50" style={{ ["--a" as string]: "360deg" }}>
      {/* desert: the same photo, sand-toned */}
      <Image src={IMG.src} alt="" fill priority sizes="100vw" className="-z-30 object-cover [filter:grayscale(1)_sepia(1)_saturate(1.7)_hue-rotate(-6deg)_brightness(1.12)_contrast(.9)]" />
      {/* watered: full colour, revealed behind the arm */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20"
        style={{
          maskImage: "conic-gradient(from 0deg at var(--cx) var(--cy), #000 var(--a), transparent calc(var(--a) + .6deg))",
          WebkitMaskImage: "conic-gradient(from 0deg at var(--cx) var(--cy), #000 var(--a), transparent calc(var(--a) + .6deg))",
        }}
      >
        <Image src={IMG.src} alt="Centre pivot circles of green crops in the Libyan desert" fill priority sizes="100vw" className="object-cover" />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/65 via-black/25 to-transparent rtl:bg-gradient-to-l" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/40 to-transparent" />

      {/* the pivot: hub, arm with towers and a lime spray along its edge */}
      <div aria-hidden className="pointer-events-none absolute inset-0" dir="ltr">
        <div
          className="absolute h-[3px] origin-left"
          style={{
            left: "var(--cx)",
            top: "var(--cy)",
            width: "var(--r)",
            marginTop: -1.5,
            transform: "rotate(calc(var(--a) - 90deg))",
            background: "linear-gradient(90deg, #f1eee9, #f1eee9 96%, transparent)",
            boxShadow: "0 0 18px 3px rgba(198,243,92,.55), 0 0 2px rgba(0,0,0,.5)",
          }}
        >
          {/* towers along the span */}
          {[0.25, 0.5, 0.75, 0.98].map((p) => (
            <span key={p} className="absolute top-1/2 size-[9px] -translate-x-1/2 -translate-y-1/2 border-2 border-sand-50 bg-[#43780e]" style={{ left: `${p * 100}%` }} />
          ))}
          {/* the spray just behind the arm */}
          <span className="absolute top-[3px] left-0 h-10 w-full origin-top -skew-x-[30deg] bg-gradient-to-b from-[rgba(198,243,92,.35)] to-transparent blur-[6px]" />
        </div>
        <div data-hub className="absolute" style={{ left: "var(--cx)", top: "var(--cy)" }}>
          <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full border-2 border-sand-50 bg-[#43780e]" />
          <span className="absolute -top-2.5 -left-2.5 size-5 animate-ping rounded-full bg-[#c6f35c]/50" />
          <span data-fade className="absolute top-5 left-1/2 -translate-x-1/2 bg-black/45 px-2.5 py-1 font-mono text-[11px] tracking-[0.12em] whitespace-nowrap text-sand-50 uppercase backdrop-blur">
            {watered} <span data-pct>100%</span>
          </span>
        </div>
      </div>

      <div className="wrap relative flex h-full flex-col justify-end pt-32 pb-14 md:pb-20">
        <h1 className="max-w-[11ch] text-[clamp(48px,6.4vw,80px)] leading-[0.98] font-medium tracking-[-0.04em] text-balance">{title}</h1>
        <p data-fade className="mt-6 max-w-[440px] text-[17px] leading-[1.55] text-pretty text-sand-50/90">
          {body}
        </p>
      </div>
    </section>
  );
}
