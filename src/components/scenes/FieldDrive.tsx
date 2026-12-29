"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSite } from "@/components/providers/SiteProvider";
import { SplitHeading } from "@/components/motion/Reveal";
import { services } from "@/content/more";
import { ScrollTrigger } from "@/lib/gsap";
import { href } from "@/lib/i18n";

/**
 * "We Stay in the Field": a tractor holds the middle of the screen while the services pass behind it sideways.
 * The page scrolls down, the stage is sticky. The services stand on the inside of a large drum, so each one comes
 * in at an angle, faces the reader square on, and turns away as it leaves. The wheels turn with the distance covered.
 * Arabic runs the other way, with a render of the tractor's other side so its lettering still reads.
 * Lite mode and reduced motion get the three services as plain cards (see [data-drive][data-still] in globals.css).
 * The tractor's layers come from scripts/claas/side_view.py, which also prints the wheel positions used here.
 */
const TRACTOR = {
  ltr: { side: "right", front: { left: "59.177%", top: "56.403%", width: "25.953%" }, rear: { left: "5.004%", top: "43.774%", width: "33.469%" } },
  rtl: { side: "left", front: { left: "14.87%", top: "56.403%", width: "25.953%" }, rear: { left: "61.526%", top: "43.774%", width: "33.469%" } },
};

/** in screen heights: how long each service rests, and how long the drive to the next one takes */
const REST = 0.28;
const DRIVE = 0.85;
/** angle between two services on the drum, and its radius in screen widths */
const STEP = 52;
const RADIUS = 0.92;

const N = services.length;
const TRAVEL = REST * N + DRIVE * (N - 1);
const smooth = (t: number) => t * t * (3 - 2 * t);

export function FieldDrive({ title, lead }: { title: string; lead: string }) {
  const { lang, lite, lenis } = useSite();
  const root = useRef<HTMLElement>(null);
  const rtl = lang === "ar";
  const t = rtl ? TRACTOR.rtl : TRACTOR.ltr;

  useEffect(() => {
    const section = root.current!;
    const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-drive-card]"));
    const tractor = section.querySelector<HTMLElement>("[data-drive-tractor]")!;
    const wheels = Array.from(tractor.querySelectorAll<HTMLElement>("[data-wheel]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dir = rtl ? -1 : 1;
    let raf = 0;
    let still = false;

    const update = () => {
      raf = 0;
      if (still) return;
      const vh = window.innerHeight;
      const vw = document.documentElement.clientWidth;
      const y = Math.min(TRAVEL, Math.max(0, -section.getBoundingClientRect().top / vh));
      // which service is in front: whole numbers at rest, in between while driving
      const leg = Math.min(N - 1, Math.floor(y / (REST + DRIVE)));
      const at = Math.min(N - 1, leg + smooth(Math.min(1, Math.max(0, (y - leg * (REST + DRIVE) - REST) / DRIVE))));
      const r = RADIUS * vw;
      cards.forEach((card, i) => {
        const p = i - at;
        card.style.visibility = Math.abs(p) > 1.3 ? "hidden" : "";
        card.style.opacity = String(1 - 0.5 * Math.min(1, Math.abs(p)));
        card.style.transform = `translateZ(${r}px) rotateY(${-dir * p * STEP}deg) translateZ(${-r}px)`;
      });
      const road = ((at * STEP * Math.PI) / 180) * r;
      wheels.forEach((w) => {
        w.style.transform = `rotate(${(dir * road * 360) / (Math.PI * w.offsetWidth)}deg)`;
      });
    };

    const setup = () => {
      const was = still;
      still = lite || reduced.matches;
      section.toggleAttribute("data-still", still);
      if (still) [...cards, ...wheels].forEach((el) => el.removeAttribute("style"));
      update();
      // the scenes below are measured from where this one ends
      if (was !== still) requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    setup();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    reduced.addEventListener("change", setup);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduced.removeEventListener("change", setup);
    };
  }, [lite, rtl]);

  /** keyboard: tabbing to a service drives to it */
  const reach = (i: number, el: HTMLElement) => {
    const section = root.current!;
    if (section.hasAttribute("data-still") || !el.matches(":focus-visible")) return;
    const y = section.getBoundingClientRect().top + window.scrollY + (i * (REST + DRIVE) + REST / 2) * window.innerHeight;
    if (lenis.current) lenis.current.scrollTo(y);
    else window.scrollTo(0, y);
  };

  return (
    <section ref={root} data-drive className="relative bg-sand-50" style={{ "--travel": `${100 + TRAVEL * 100}svh` } as React.CSSProperties}>
      <div data-drive-stage data-no-reveal className="sticky top-0 h-svh overflow-clip">
        <div className="wrap pt-[13svh] md:grid md:grid-cols-12 md:items-end md:gap-8">
          <SplitHeading className="h2 font-light! md:col-span-6">{title}</SplitHeading>
          <p className="mt-3 max-w-[520px] text-[15px] leading-[1.4] text-pretty text-ink-900/70 md:col-span-5 md:col-start-8 md:mt-0 md:text-[17px]">{lead}</p>
        </div>

        <ul data-drive-list className="absolute inset-0">
          {services.map((s, i) => (
            <li key={s.id} data-drive-card className="absolute inset-x-0 top-[31svh] mx-auto w-[84vw] will-change-transform md:top-[29svh] md:w-[min(76vw,132svh)]">
              <Link
                href={href(`/services#${s.id}`, lang)}
                onFocus={(e) => reach(i, e.currentTarget)}
                className={`group flex flex-col gap-4 focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-green-700 md:gap-[3vw] ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"}`}
              >
                <div data-drive-photo className="relative h-[23svh] shrink-0 max-md:[@media(max-height:720px)]:h-[18svh] md:order-2 md:h-[36svh] md:w-[48%]">
                  <div className="absolute inset-0 overflow-hidden">
                    <Image src={s.image} alt="" fill loading="eager" fetchPriority="low" sizes="(max-width:768px) 84vw, 40vw" className="object-cover object-[50%_38%] transition-transform duration-700 group-hover:scale-[1.04]" />
                  </div>
                  <span className="absolute start-0 top-0 grid size-9 place-items-center bg-green-700 text-[17px] font-medium text-sand-50 tabular-nums md:size-11 md:text-[20px]">{i + 1}</span>
                </div>
                <div className="min-w-0 flex-1 md:order-1">
                  <p className="text-[40px] leading-none font-normal tracking-tight text-balance text-ink-900 transition-colors duration-300 group-hover:text-green-700 md:text-[min(6.2vw,11svh)] md:leading-[0.98]">
                    {s.title[lang]}
                  </p>
                  <p className="mt-3 max-w-[340px] text-[16px] leading-[1.4] text-pretty text-ink-900/75 md:mt-5 md:text-[18px]">{s.short[lang]}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {/* the tractor: wheels that turn, under a body with openings where they show */}
        <div data-drive-tractor dir="ltr" aria-hidden className="pointer-events-none absolute bottom-[7svh] left-1/2 w-[min(62vw,38svh)] max-md:[@media(max-height:720px)]:bottom-[4svh] max-md:[@media(max-height:720px)]:w-[29svh] -translate-x-1/2 md:w-[min(34vw,50svh)]">
          <div className="absolute inset-x-[4%] -bottom-[3%] h-[7%] rounded-[50%] bg-ink-900/45 blur-md" />
          <div data-drive-body className="relative">
            {(["rear", "front"] as const).map((w) => (
              <div key={w} className="absolute aspect-square" style={t[w]}>
                <div data-wheel className="relative size-full will-change-transform">
                  <Image src={`/media/drive/${t.side}-${w}.webp`} alt="" fill unoptimized loading="eager" fetchPriority="low" sizes="200px" />
                </div>
              </div>
            ))}
            <Image src={`/media/drive/${t.side}-body.webp`} alt="" width={1200} height={710} unoptimized loading="eager" fetchPriority="low" className="relative w-full" />
          </div>
        </div>
      </div>
    </section>
  );
}
