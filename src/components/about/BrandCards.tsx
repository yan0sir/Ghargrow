"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/*
 * Partner brands as three tall cards. On hover each card tilts toward the pointer in 3D, a soft light follows
 * the pointer across its surface and the logo plate lifts off the card. The cards deal in from below,
 * one after another, when the row scrolls into view.
 */
export type BrandCard = { name: string; logo: string; role: string; blurb: string; href: string; cta: string; tall?: boolean };

export function BrandCards({ items }: { items: BrandCard[] }) {
  const root = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const still = document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const cards = gsap.utils.toArray<HTMLElement>("[data-tilt]", el);
      if (still) return;
      gsap.from(cards, { y: 90, rotate: (i) => (i - 1) * 4, opacity: 0, duration: 1.2, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
      const fine = window.matchMedia("(pointer: fine)").matches;
      if (!fine) return;
      const offs = cards.map((card) => {
        const face = card.querySelector<HTMLElement>("[data-face]")!;
        const rx = gsap.quickTo(face, "rotationX", { duration: 0.6, ease: "power3.out" });
        const ry = gsap.quickTo(face, "rotationY", { duration: 0.6, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width,
            y = (e.clientY - r.top) / r.height;
          ry((x - 0.5) * 14);
          rx((0.5 - y) * 12);
          face.style.setProperty("--mx", `${x * 100}%`);
          face.style.setProperty("--my", `${y * 100}%`);
        };
        const leave = () => (rx(0), ry(0));
        card.addEventListener("pointermove", move);
        card.addEventListener("pointerleave", leave);
        return () => {
          card.removeEventListener("pointermove", move);
          card.removeEventListener("pointerleave", leave);
        };
      });
      return () => offs.forEach((f) => f());
    },
    { scope: root },
  );

  return (
    <ul ref={root} className="grid gap-5 md:grid-cols-3 md:gap-6">
      {items.map((b) => (
        <li key={b.name} data-tilt className="[perspective:1000px]">
          <Link
            href={b.href}
            data-face
            className="group relative isolate flex min-h-[460px] flex-col justify-between overflow-hidden bg-green-900 p-7 text-sand-50 outline-offset-4 [transform-style:preserve-3d] md:min-h-[520px] md:p-8"
          >
            {/* the light that follows the pointer */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{ background: "radial-gradient(420px circle at var(--mx,50%) var(--my,30%), rgba(198,243,92,.22), transparent 60%)" }}
            />
            <span aria-hidden className="pointer-events-none absolute inset-0 border border-sand-50/10 transition-colors duration-500 group-hover:border-[#c6f35c]/60" />
            {/* logo plate, lifted in 3D */}
            <span className="flex h-32 items-center justify-center bg-sand-50 transition-transform duration-500 [transform:translateZ(0)] group-hover:[transform:translateZ(40px)]">
              <Image src={b.logo} alt={b.name} width={600} height={160} className={`${b.tall ? "h-16" : "h-9"} w-auto`} />
            </span>
            <span className="[transform:translateZ(20px)]">
              <span className="block font-mono text-[12px] tracking-[0.12em] text-[#c6f35c] uppercase">{b.role}</span>
              <span className="mt-4 block text-[clamp(22px,1.8vw,28px)] leading-[1.2] font-medium tracking-[-0.02em] text-balance">{b.blurb}</span>
              <span className="mt-8 inline-flex items-center gap-2 border-b border-sand-50/40 pb-1 text-[15px] transition-colors group-hover:border-[#c6f35c] group-hover:text-[#c6f35c]">
                {b.cta}
                <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1">
                  →
                </span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
