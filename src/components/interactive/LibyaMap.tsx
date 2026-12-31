"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/components/providers/SiteProvider";
import { branches, type Branch } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { IconPhone, IconWhatsApp } from "@/components/ui/Icons";

/*
 * Stylised Libya outline (simplified from approximate border coordinates — not survey-accurate).
 * Projection: equirectangular over lon 9–26°E, lat 19–34°N.
 */
const LON0 = 9,
  LON1 = 26,
  LAT0 = 19,
  LAT1 = 34;
const VW = 600,
  VH = (VW * (LAT1 - LAT0)) / (LON1 - LON0);
const px = (lon: number, lat: number) => [((lon - LON0) / (LON1 - LON0)) * VW, ((LAT1 - lat) / (LAT1 - LAT0)) * VH] as const;

const outline: [number, number][] = [
  [11.56, 33.17], [12.3, 32.84], [13.19, 32.89], [14.2, 32.72], [15.2, 32.35], [15.6, 31.65], [16.6, 31.2], [17.6, 30.9], [18.6, 30.45],
  [19.2, 30.3], [19.75, 30.6], [20.15, 31.2], [20.05, 32.1], [20.55, 32.55], [21.6, 32.9], [22.6, 32.8], [23.2, 32.45], [23.95, 32.05],
  [24.7, 31.95], [25.15, 31.6], [24.85, 31.0], [24.95, 30.1], [24.7, 29.2], [25.0, 28.0], [25.0, 22.0], [25.0, 20.0], [24.0, 20.0],
  [24.0, 19.5], [21.0, 21.0], [18.0, 22.5], [16.0, 23.45], [15.0, 23.0], [14.2, 22.6], [13.5, 23.1], [12.0, 23.5], [11.6, 24.3],
  [10.3, 24.6], [10.0, 25.3], [9.4, 26.2], [9.9, 27.0], [9.8, 28.0], [9.6, 29.0], [9.5, 30.2], [10.2, 30.8], [10.0, 31.4], [10.9, 32.2],
  [11.5, 32.6],
];
const outlinePath = "M" + outline.map(([lo, la]) => px(lo, la).map((n) => n.toFixed(1)).join(",")).join(" L") + " Z";

/**
 * With a title (home page) everything shares one screen: the title and the tractor that parks above the branches
 * (scenes/TractorTurn.tsx) start on one line, the map and the branches end on another.
 */
export function LibyaMap({ title }: { title?: React.ReactNode }) {
  const { d, lang } = useSite();
  const [active, setActive] = useState<Branch>(branches[0]);
  const svgRef = useRef<SVGSVGElement>(null);

  /*
   * When the map is actually on screen: the border draws itself in one continuous stroke, the land and
   * labels fade in, then the three branch cities pop up one after another.
   * (An IntersectionObserver rather than a ScrollTrigger: the pinned 3D sections above shift the page after
   * ScrollTrigger measures it, which made the drawing fire long before the map was visible.)
   */
  useGSAP(
    () => {
      const svg = svgRef.current!;
      if (document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const q = gsap.utils.selector(svg);
      const border = svg.querySelector("[data-border]") as SVGPathElement;
      const blen = border.getTotalLength();
      // real lengths (not pathLength) so the stroke reliably appears only where the pen has been
      border.setAttribute("stroke-dasharray", `${blen} ${blen}`);
      border.setAttribute("stroke-dashoffset", String(blen));
      gsap.set(q("[data-land], [data-label]"), { opacity: 0 });
      gsap.set(q("[data-city]"), { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" });
      const tl = gsap
        .timeline({ paused: true })
        .to(q("[data-border]"), {
          duration: 2.2,
          ease: "none",
          // a pen tip leads the stroke round the border, so it reads as being drawn by hand
          onUpdate() {
            const path = svg.querySelector("[data-border]") as SVGPathElement;
            const pen = svg.querySelector("[data-pen]") as SVGCircleElement;
            const len = path.getTotalLength();
            const pt = path.getPointAtLength(len * this.progress());
            pen.setAttribute("cx", String(pt.x));
            pen.setAttribute("cy", String(pt.y));
            path.setAttribute("stroke-dashoffset", String(len * (1 - this.progress())));
            pen.style.opacity = this.progress() < 1 ? "1" : "0";
          },
        })
        .to(q("[data-land]"), { opacity: 1, duration: 0.8, ease: "power2.out" }, "-=0.3")
        .to(q("[data-label]"), { opacity: 1, duration: 0.5, ease: "power2.out" }, "<")
        .to(q("[data-city]"), { opacity: 1, scale: 1, duration: 0.7, stagger: 0.25, ease: "back.out(2)" }, "-=0.2");
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          tl.play();
          io.disconnect();
        },
        { threshold: 0.45 },
      );
      io.observe(svg);
      return () => io.disconnect();
    },
    { scope: svgRef },
  );

  return (
    <div className={`grid gap-10 lg:grid-cols-12 ${title ? "lg:h-[clamp(430px,calc(100svh-168px),640px)] lg:grid-rows-1 lg:gap-x-12" : "lg:items-center"}`}>
      {/* map on the start side, locations on the end side */}
      <div className={title ? "flex min-h-0 flex-col gap-12 lg:col-span-5 lg:gap-6" : "lg:col-span-6"}>
        {title}
        <svg ref={svgRef} viewBox={`0 0 ${VW} ${title ? 513 : VH}`} preserveAspectRatio={lang === "ar" ? "xMaxYMax" : "xMinYMax"} className={title ? "mx-auto w-[min(100%,560px)] lg:mx-0 lg:min-h-0 lg:w-full lg:flex-1" : "mx-auto w-[min(100%,560px)]"} role="img" aria-label="Map of Libya with Ghargrow branches">
          <defs>
            <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse">
              <circle cx="5" cy="5" r="1.4" fill="#43780e" opacity="0.35" />
            </pattern>
          </defs>
          <path data-land d={outlinePath} fill="url(#dots)" stroke="none" />
          <path
            data-border
            d={outlinePath}
            fill="none"
            stroke="#43780e"
            strokeWidth={1.8}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle data-pen r={5} fill="#43780e" opacity={0} style={{ transition: "opacity .3s" }} />
          {/* Mediterranean label */}
          <text data-label x={px(16, 33.6)[0]} y={px(16, 33.6)[1]} fontSize={12} fill="#67635c" fontFamily="var(--font-geist-mono)" letterSpacing={3}>
            {lang === "ar" ? "البحر المتوسط" : "MEDITERRANEAN SEA"}
          </text>
          {/* Tripoli reference */}
          {(() => {
            const [tx, ty] = px(13.19, 32.89);
            return (
              <g data-label>
                <circle cx={tx} cy={ty} r={3} fill="#67635c" />
                <text x={tx + 8} y={ty + 16} fontSize={12} fill="#67635c">
                  {lang === "ar" ? "طرابلس" : "Tripoli"}
                </text>
              </g>
            );
          })()}
          {branches.map((b) => {
            const [bx, by] = px(b.lon, b.lat);
            const on = b.id === active.id;
            return (
              <g data-city key={b.id} className="cursor-pointer" onClick={() => setActive(b)} onMouseEnter={() => setActive(b)}>
                <circle cx={bx} cy={by} r={on ? 26 : 16} fill="#43780e" opacity={0.15}>
                  <animate attributeName="r" values={on ? "16;30;16" : "12;18;12"} dur="2.4s" repeatCount="indefinite" />
                </circle>
                <circle cx={bx} cy={by} r={8} fill={on ? "#43780e" : "#f1eee9"} stroke="#43780e" strokeWidth={3} />
                <text x={bx} y={by - 18} textAnchor="middle" fontSize={16} fill="#14140f" fontWeight={on ? 600 : 400}>
                  {b.city[lang]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className={`flex min-w-0 flex-col justify-end ${title ? "lg:min-h-0 lg:col-span-7" : "lg:col-span-6"}`}>
        {title && <div data-turn-next aria-hidden className="h-[56vw] max-h-[340px] lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1" />}
        <ul className="grid gap-2 sm:grid-cols-3">
        {branches.map((b) => {
          const on = b.id === active.id;
          return (
            <li
              key={b.id}
              onMouseEnter={() => setActive(b)}
              onFocus={() => setActive(b)}
              className={`flex min-h-[130px] min-w-0 rounded-card flex-col justify-between p-5 transition-colors duration-300 sm:min-h-[170px] sm:p-4 xl:p-5 ${
                on ? "bg-green-700 text-sand-50" : "bg-sand-50 text-ink-900"
              }`}
            >
              <p className={`text-[15px] ${on ? "text-sand-50/90" : "text-ink-900/60"}`}>
                {b.hq ? (lang === "ar" ? "المقر الرئيسي" : "Headquarters") : lang === "ar" ? "فرع" : "Branch"}
              </p>
              <div>
                <p className="flex items-center gap-3 text-[clamp(22px,2vw,28px)] leading-tight">
                  <span aria-hidden className={`size-3 shrink-0 rounded-full ${on ? "bg-green-300" : "bg-green-700"}`} />
                  {b.city[lang]}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] sm:flex-col sm:items-start sm:text-[13px] lg:text-[12px] xl:text-[13px] 2xl:text-[15px]">
                  <a dir="ltr" href={`tel:${b.phone}`} className="inline-flex items-center gap-2 py-1 font-mono whitespace-nowrap hover:underline">
                    <IconPhone /> {b.phoneDisplay}
                  </a>
                  <a
                    href={waLink(b.whatsapp, d.contact.waGeneral)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 py-1 hover:underline"
                  >
                    <IconWhatsApp /> {d.cta.whatsapp}
                  </a>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      </div>
    </div>
  );
}
