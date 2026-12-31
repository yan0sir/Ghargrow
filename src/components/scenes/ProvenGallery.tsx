"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { Btn } from "@/components/ui/Btn";
import { ScrollTrigger } from "@/lib/gsap";

/**
 * "Proven Machinery, Local Support": the heading and the copy on one half of the screen, a photo of a pivot filling
 * the other half from top to bottom. As the page scrolls (the stage is sticky meanwhile):
 *   1. the copy slides off to the start side and the photo follows it, over the heading
 *   2. the photo goes all the way to the screen's start edge, then shrinks away from the edges into a frame (never
 *      wider than it was) and a second heading appears beside the frame, level with it
 *   3. the 3D journey that follows (FarmStory) overlaps this last screen: the photo fades into a line drawing of
 *      its pivot, which then shrinks and turns until it sits on the 3D pivot, and the 3D takes over
 * Phones get the same sequence: the copy fills the screen width, the final frame spans the screen and the
 * second heading sits under it. Reduced motion / lite mode shows the copy, the photo and the heading in a column.
 */
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function ProvenGallery({
  title,
  title2,
  photo,
  body,
  cta,
  ctaHref,
}: {
  title: string;
  /** the heading that appears beside the enlarged photo */
  title2: string;
  /** the pivot photo; the line drawing and the 3D scene that follow are matched to it */
  photo: string;
  body: string;
  cta: string;
  ctaHref: string;
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const head1 = useRef<HTMLHeadingElement>(null);
  const head2 = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const section = root.current!;
    const strip = track.current!;
    const text = copy.current!;
    const h1 = head1.current!;
    const h2 = head2.current!;
    const last = strip.querySelector<HTMLElement>("li:last-child")!;
    const mq = window.matchMedia("(min-width: 768px)");
    const still = () =>
      document.documentElement.classList.contains("lite") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // measured in measure(): how far the strip travels, and the photo's start and end boxes
    let slide = 0,
      hold = 0,
      grow = 0,
      shrink = 0,
      raf = 0;
    const box = { w0: 0, h0: 0, w1: 0, h1: 0, dy: 0, inset: 0 };

    const reset = () => {
      strip.style.transform = "";
      text.style.opacity = "";
      h1.style.opacity = h1.style.transform = "";
      h2.style.opacity = h2.style.transform = h2.style.top = "";
      last.style.width = last.style.height = last.style.transform = last.style.opacity = last.style.visibility = last.style.borderRadius = "";
      section.style.removeProperty("--pg-close");
    };

    const measure = () => {
      reset();
      if (still()) {
        if (section.style.height) requestAnimationFrame(() => ScrollTrigger.refresh());
        section.style.height = "";
        section.dataset.still = "";
        slide = 0;
        return;
      }
      delete section.dataset.still;
      const vw = window.innerWidth,
        vh = window.innerHeight;
      const phone = !mq.matches;
      const rtl = document.documentElement.dir === "rtl";
      const gutter = parseFloat(getComputedStyle(text).paddingInlineStart) || 24;
      const r = last.getBoundingClientRect();
      // 1: until the photo touches the start edge of the screen (phones: the gutter, where its frame already is)
      const edge = phone ? gutter : 0;
      slide = Math.max(0, rtl ? vw - edge - r.right : r.left - edge);
      // 2: it shrinks into a frame, vertically centred on the screen; the frame starts at the gutter
      box.inset = gutter - edge;
      box.w0 = r.width;
      box.h0 = r.height;
      // phones: the frame spans the screen, a little above centre, with the second heading under it
      box.w1 = phone ? Math.round(vw - 2 * gutter) : 0;
      box.h1 = phone ? Math.round(Math.min(vh * 0.5, box.w1 * 1.2)) : Math.round(vh * 0.7);
      if (!phone) box.w1 = Math.round(Math.min(r.width * 0.92, box.h1 * 1.55));
      const centre = phone ? vh * 0.4 : vh / 2;
      // it grows upwards from the strip's bottom line; this lifts it so it ends centred where it should
      const bottom = r.bottom - stage.current!.getBoundingClientRect().top;
      box.dy = centre + box.h1 / 2 - bottom;
      hold = vh * 0.6; // the copy stays put for a while before the strip starts to travel
      grow = vh * 1.1;
      shrink = vh * 0.8;
      // the second heading sits beside the final frame, centred on it
      const start = phone ? gutter : gutter + box.w1 + vw * 0.045;
      h2.style.setProperty("--x", `${start}px`);
      h2.style.setProperty("--w", `${vw - start - gutter}px`);
      h2.style.top = phone ? `${centre + box.h1 / 2 + 28}px` : "";
      h2.dataset.below = phone ? "1" : "";
      const height = `${vh + hold + slide + grow + shrink}px`;
      if (section.style.height !== height) {
        section.style.height = height;
        // the pinned 3D section below depends on where this one ends
        requestAnimationFrame(() => ScrollTrigger.refresh());
      }
      update();
    };

    const update = () => {
      raf = 0;
      if (!slide) return;
      const y = -section.getBoundingClientRect().top - hold;
      const rtl = document.documentElement.dir === "rtl";
      // phase 1: the strip travels
      const shift = Math.min(slide, Math.max(0, y));
      strip.style.transform = `translate3d(${rtl ? shift : -shift}px, 0, 0)`;
      text.style.opacity = String(Math.max(0, 1 - Math.max(0, shift - text.offsetWidth * 0.35) / (text.offsetWidth * 0.9)));
      // phase 2: the photo pulls in from the edges, heading one gives way to heading two
      const q = ease(clamp((y - slide) / (grow * 0.75)));
      // phase 3: when the 3D journey below takes over (data-handoff, set by FarmStory) the frame holds still while
      // the photo fades into a line drawing of its machine, which then shrinks onto the 3D pivot; otherwise the frame
      // closes to a line
      const rr = clamp((y - slide - grow) / shrink);
      const handoff = "handoff" in section.dataset;
      section.style.setProperty("--pg-close", rr.toFixed(4));
      last.style.opacity = handoff && rr > 0 ? String(1 - ease(clamp(rr / 0.7))) : "";
      last.style.visibility = handoff && rr >= 0.7 ? "hidden" : "";
      const r = handoff ? 0 : ease(rr);
      const H = r > 0 ? box.h1 * (1 - r) : lerp(box.h0, box.h1, q);
      // always set, so a quick scroll back up never leaves the photo at its smaller size
      last.style.width = `${lerp(box.w0, box.w1, q)}px`;
      last.style.height = `${H}px`;
      last.style.borderRadius = `${15 * (mq.matches ? q : 1)}px`; // square while it touches the screen's edges
      last.style.transform = `translate3d(${(rtl ? -1 : 1) * box.inset * q}px, ${r > 0 ? box.dy - (box.h1 - H) / 2 : box.dy * q}px, 0)`;
      h1.style.opacity = String(1 - clamp(q * 2.2));
      h1.style.transform = `translate3d(0, ${-30 * q}px, 0)`;
      const t2 = clamp((q - 0.45) / 0.55);
      h2.style.opacity = String(t2 * (1 - clamp(ease(rr) * 2.5)));
      h2.style.transform = h2.dataset.below
        ? `translate3d(0, ${24 * (1 - t2)}px, 0)`
        : `translate3d(${(rtl ? -1 : 1) * 40 * (1 - t2)}px, -50%, 0)`;
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(() => measure());
    ro.observe(text);
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    mq.addEventListener("change", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      mq.removeEventListener("change", measure);
      reset();
    };
  }, []);

  return (
    <section ref={root} data-pg className="relative bg-[#f1eee9]">
      <div
        ref={stage}
        className="sticky top-0 flex h-svh flex-col justify-between overflow-hidden pt-[max(13svh,var(--below-nav))] pb-[11svh] md:pt-[max(15svh,var(--below-nav))]"
      >
        <h2 ref={head1} className="wrap w-full h2 md:mx-0 md:w-1/2 md:pe-4 whitespace-pre-line text-black!">
          {title}
        </h2>

        <div ref={track} data-pg-track className="absolute start-0 bottom-[11svh] flex w-max md:bottom-0 items-end will-change-transform">
          {/* copy: first in the strip, so it leaves first */}
          <div ref={copy} className="w-screen shrink-0 px-[var(--gutter)] md:w-[calc(min(400px,28vw)+var(--gutter))] md:pe-0 md:pb-[11svh]">
            <p className="max-w-[400px] text-[clamp(15px,1.25vw,18px)] leading-[1.35] text-pretty text-[#524f4b]">{body}</p>
            <Btn href={ctaHref} variant="primary" className="mt-7">
              {cta}
            </Btn>
          </div>

          {/* gap that leaves the photo on exactly the end half of the screen */}
          <div
            aria-hidden
            data-pg-gap
            className="hidden shrink-0 md:block md:w-[calc(50vw-min(400px,28vw)-var(--gutter))]"
          />

          <ul className="flex items-end pe-[var(--gutter)]">
            <li data-green className="relative h-[50svh] w-[calc(100vw-2*var(--gutter))] shrink-0 overflow-hidden bg-sand-200 will-change-[width,height,transform] md:h-svh md:w-[50vw]">
              <Image src={photo} alt="Western centre pivot watering a green alfalfa field from above" fill unoptimized loading="eager" fetchPriority="low" sizes="(max-width:768px) 90vw, 55vw" className="object-cover" />
            </li>
          </ul>
        </div>

        {/* second heading: beside the enlarged photo on desktop, under it on phones */}
        <h2
          ref={head2}
          data-pg-h2
          className="wrap h2 absolute top-1/2 start-[var(--x)] w-[var(--w)] max-w-none px-0 text-black! opacity-0"
        >
          {title2}
        </h2>
      </div>
    </section>
  );
}
