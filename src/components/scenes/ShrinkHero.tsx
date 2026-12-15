"use client";

import { useEffect, useRef } from "react";

/**
 * Full-screen hero that draws in as the page scrolls (after the hero on registix.com/vendors): its sides pull in
 * to the page gutter, the bottom end corner is cut off at an angle, and the copy dims. Children are the hero's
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
      const h = s.offsetHeight,
        w = s.offsetWidth;
      const p = still ? 0 : Math.min(1, Math.max(0, window.scrollY / (h * 0.75)));
      const e = 1 - (1 - p) ** 2;
      const side = e * (parseFloat(getComputedStyle(s).getPropertyValue("--gutter")) || 24);
      const cut = e * Math.min(64, w * 0.05);
      const rtl = document.documentElement.dir === "rtl";
      const L = side,
        R = w - side;
      s.style.clipPath =
        p > 0
          ? rtl
            ? `polygon(${L}px 0, ${R}px 0, ${R}px ${h}px, ${L + cut}px ${h}px, ${L}px ${h - cut}px)`
            : `polygon(${L}px 0, ${R}px 0, ${R}px ${h - cut}px, ${R - cut}px ${h}px, ${L}px ${h}px)`
          : "";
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
