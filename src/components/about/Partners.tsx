"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { brands } from "@/content/catalog";
import { href } from "@/lib/i18n";
import { IconArrow } from "@/components/ui/Icons";

/** Each partner with the machine that stands for it. `logo` sizes even out how big the three marks look. */
const PARTNERS = [
  { id: "claas", to: "tractors-machinery", machine: "claas-axion-820", src: "/media/logo/claas.png", w: 600, h: 106, logo: "h-8" },
  { id: "western", to: "irrigation", machine: "western-center-pivot", src: "/media/logo/western.png", w: 600, h: 120, logo: "h-8" },
  { id: "arcusin", to: "bale-handling", machine: "arcusin-autostack-xp", src: "/media/logo/arcusin-trim.png", w: 801, h: 134, logo: "h-9" },
] as const;

/**
 * The partner brands as three cards in a row. One is open: it is wider, says what the brand makes, and its machine
 * turns on the spot. Pointing at another card (or tabbing to it) opens that one instead. On phones all three are open.
 */
export function Partners({ title }: { title: string }) {
  const { d, lang } = useSite();
  const root = useRef<HTMLUListElement>(null);
  const films = useRef<(HTMLVideoElement | null)[]>([]);
  const [open, setOpen] = useState(0);
  const [seen, setSeen] = useState(false); // has come into view once: play the entrance
  const [near, setNear] = useState(false); // is in view now: let the open machine turn

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting);
        if (e.isIntersecting) setSeen(true);
      },
      { threshold: 0.2 },
    );
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const still = !window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)").matches;
    films.current.forEach((v, i) => {
      if (!v) return;
      if (near && !still && i === open) v.play().catch(() => {});
      else v.pause();
    });
  }, [open, near]);

  return (
    <div className="mt-20 md:mt-28">
      <h2 className="h2">{title}</h2>
      <ul ref={root} className="mt-10 flex flex-col gap-4 lg:mt-12 lg:h-[400px] lg:flex-row">
        {PARTNERS.map((p, i) => {
          const b = brands[p.id];
          const on = i === open;
          return (
            <li
              key={p.id}
              className={`min-w-0 transition-[flex-grow] duration-700 ease-out lg:basis-0 motion-reduce:transition-none ${on ? "lg:grow-[2.1]" : "lg:grow"}`}
              style={{ "--d": `${i * 130}ms` } as React.CSSProperties}
            >
              <Link
                href={href(`/products/${p.to}`, lang)}
                onPointerEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
                className="group relative flex h-full min-h-[250px] flex-col overflow-hidden rounded-card bg-white p-6 text-ink-900 md:p-8"
              >
                {/* the logo wipes in from its start side, then the line under it */}
                <Image
                  src={p.src}
                  alt={b.name}
                  width={p.w}
                  height={p.h}
                  className={`${p.logo} relative z-10 w-auto max-w-full self-start object-contain object-left transition-[clip-path] delay-[var(--d)] duration-1000 ease-out rtl:object-right ${seen ? "[clip-path:inset(0_0_0_0)]" : "motion-safe:[clip-path:inset(0_100%_0_0)] motion-safe:rtl:[clip-path:inset(0_0_0_100%)]"}`}
                />
                <span className={`relative z-10 mt-4 text-[15px] text-ink-700 transition-opacity delay-[calc(var(--d)+400ms)] duration-700 ${seen ? "" : "motion-safe:opacity-0"}`}>{b.role[lang]}</span>

                {/* what they make, only on the open card */}
                <span
                  className={`relative z-10 mt-auto block w-[56%] pt-8 transition-[opacity,translate] duration-500 lg:w-[200px] xl:w-[250px] ${on ? "lg:translate-y-0 lg:opacity-100 lg:delay-200" : "lg:translate-y-3 lg:opacity-0"}`}
                >
                  <span className="block text-[16px] leading-normal text-pretty lg:text-[17px]">{b.blurb[lang]}</span>
                  <span className="mt-5 inline-flex items-center gap-2.5 text-[16px] font-medium text-green-700">
                    {d.cta.explore}
                    <IconArrow className="size-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </span>
                </span>

                {/* the machine drives in from the end side */}
                <span
                  aria-hidden
                  className={`absolute -end-9 bottom-4 size-[190px] sm:bottom-0 sm:size-[230px] transition-[translate,opacity] delay-[calc(var(--d)+250ms)] duration-1000 ease-out sm:end-4 lg:end-1 lg:bottom-4 lg:size-[240px] xl:end-4 xl:-bottom-6 xl:size-[340px] ${seen ? "" : "motion-safe:translate-x-1/2 motion-safe:opacity-0 motion-safe:rtl:-translate-x-1/2"}`}
                >
                  <video
                    ref={(e) => {
                      films.current[i] = e;
                    }}
                    src={`/tt/${p.machine}.mp4`}
                    poster={`/tt/${p.machine}.webp`}
                    muted
                    loop
                    playsInline
                    preload="none"
                    tabIndex={-1}
                    className={`size-full object-contain transition-[scale] duration-700 ease-out ${on ? "xl:scale-110" : "lg:scale-90 xl:scale-[0.82]"}`}
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
