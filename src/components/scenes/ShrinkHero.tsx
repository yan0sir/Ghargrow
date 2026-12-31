"use client";

import { useEffect, useRef } from "react";

/**
 * Full-screen hero that draws in as the page scrolls (after the hero on registix.com/vendors): its sides pull in
 * towards the page gutter, its corners round off on both sides, and the copy dims. Children are the hero's
 * contents (background media, overlay, copy).
 */
export function ShrinkHero({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const el = useRef<HTMLElement>(null);

  useEffect(() => {
    const s = el.current!;
    const copy = s.querySelector<HTMLElement>("[data-hero-copy]");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const h = s.offsetHeight;
      const p = still ? 0 : Math.min(1, Math.max(0, window.scrollY / (h * 0.75)));
      const e = 1 - (1 - p) ** 2;
      const side = e * 0.6 * (copy ? parseFloat(getComputedStyle(copy).paddingLeft) : 24); // stays outside the copy's own margin
      const round = Math.min(1, p * 4) * (parseFloat(getComputedStyle(s).getPropertyValue("--radius-card")) || 15);
      s.style.clipPath = p > 0 ? `inset(0 ${side}px round ${round}px)` : "";
      if (copy) copy.style.opacity = String(1 - e * 0.65);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  return (
    <section ref={el} data-tone="dark" className={className}>
      {children}
    </section>
  );
}
