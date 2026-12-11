"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * A photo that opens as it scrolls in (the frame widens from an inset window to full bleed)
 * and drifts slowly inside its frame (parallax). Still under reduced motion.
 */
export function ScrollPhoto({ src, alt, sizes, className = "" }: { src: string; alt: string; sizes: string; className?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = frame.current!;
      if (document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const img = el.querySelector<HTMLElement>("[data-img]")!;
      gsap.fromTo(el, { clipPath: "inset(9% 9% 9% 9%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 25%", scrub: true } });
      gsap.fromTo(img, { yPercent: -7, scale: 1.18 }, { yPercent: 7, scale: 1.04, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    },
    { scope: frame },
  );
  return (
    <div ref={frame} className={`relative overflow-hidden ${className}`}>
      <div data-img className="absolute inset-x-0 -inset-y-[8%] will-change-transform">
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      </div>
    </div>
  );
}

/** A figure that counts up from zero once it scrolls into view. */
export function CountUp({ to, className = "" }: { to: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    const n = el.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const v = { x: 0 };
    n.textContent = "0";
    gsap.to(v, { x: to, duration: 1.8, ease: "power2.out", scrollTrigger: { trigger: n, start: "top 85%", once: true }, onUpdate: () => {
        n.textContent = String(Math.round(v.x));
      },
    });
  });
  return (
    // the tween writes this text directly, so React must not own it
    <span ref={el} className={className} dangerouslySetInnerHTML={{ __html: String(to) }} />
  );
}
