"use client";

import { useEffect, useRef } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { ScrollTrigger } from "@/lib/gsap";

/**
 * The tractor of the services scene (FieldDrive.tsx) carries on into the planner: it sets off, turns to face the
 * reader, then heads down to the other side and parks under the planner's headline.
 * From there it goes on once more, when the planner lets go of the page: past the reader again and over to the space
 * above the branches ([data-turn-next] in LibyaMap.tsx). On phones, where the planner is too tall to cross, it drives
 * into that space from the side instead.
 * The turn is a set of renders from scripts/claas/turn_view.py whose first frame matches FieldDrive's tractor exactly,
 * so one takes over from the other the moment that scene lets go of the page.
 * The frame is laid out where it parks; until it gets there it is moved from that spot, so afterwards it just scrolls
 * with the page. Lite mode and reduced motion show it already parked (see [data-planner] in globals.css).
 */
const FRAMES = 64;
/** the frames of the second drive follow those of the first */
const MORE = 47;
/** the renders' size, and how much wider and higher they are than the side view's own box */
const PIC = { w: 1000, h: 664 };
const PAD_W = 1.16;
const PAD_H = 1.3;
/** the way in screen shares, after the start and before the parking place (mirrored for Arabic) */
const WAY = {
  wide: [
    [0.76, 0.6],
    [0.76, 0.42],
    [0.47, 0.57],
  ],
  phone: [
    [0.53, 0.72],
    [0.57, 0.64],
    [0.54, 0.61],
  ],
};
/** degrees turned along the way, as in turn_view.py (only the shadow needs it here) */
const YAW = [
  [0, 0],
  [0.14, 7],
  [0.5, 84],
  [0.64, 104],
  [0.88, 146],
  [1, 150],
];

/** the second drive: the way across, and the degrees turned */
const WAY2 = [
  [0.18, 0.72],
  [0.4, 0.62],
];
const YAW2 = [
  [0, 150],
  [0.1, 142],
  [0.38, 88],
  [0.72, 40],
  [1, 30],
];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const yawAt = (keys: number[][], t: number) => {
  const i = Math.max(1, keys.findIndex(([u]) => u >= t));
  const [a, b] = [keys[i - 1], keys[i]];
  return ((a[1] + ((t - a[0]) / (b[0] - a[0])) * (b[1] - a[1])) * Math.PI) / 180;
};
/** a rounded line through all the points */
const along = (p: number[], t: number) => {
  const n = p.length - 1;
  const i = Math.min(n - 1, Math.floor(t * n));
  const u = t * n - i;
  const [b, c] = [p[i], p[i + 1]];
  const a = p[i - 1] ?? b;
  const d = p[i + 2] ?? c;
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
};

export function TractorTurn({ className = "" }: { className?: string }) {
  const { lang, lite } = useSite();
  const rtl = lang === "ar";
  const slot = useRef<HTMLDivElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const place = slot.current!;
    const box = mover.current!;
    const pic = canvas.current!;
    const shadow = shade.current!;
    const section = place.closest<HTMLElement>("[data-planner]")!;
    const stage = section.querySelector<HTMLElement>("[data-planner-stage]")!;
    const drive = document.querySelector<HTMLElement>("[data-drive]");
    const driveStage = drive?.querySelector<HTMLElement>("[data-drive-stage]");
    const first = drive?.querySelector<HTMLElement>("[data-drive-tractor]");
    const body = drive?.querySelector<HTMLElement>("[data-drive-body]");
    const next = document.querySelector<HTMLElement>("[data-turn-next]");
    const ctx = pic.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 1023px)");
    const imgs: HTMLImageElement[] = [];
    let near = false;
    let still = false;
    let more = false;
    let raf = 0;
    let drawn = -1;

    const ready = (i: number) => !!imgs[i]?.complete && imgs[i].naturalWidth > 0;
    const load = () => {
      if (!near) return;
      // the first and last frames are fetched before the ones between them; phones take every other one
      const step = phone.matches ? 2 : 1;
      const list = still ? [FRAMES - 1] : [0, FRAMES - 1, ...Array.from({ length: FRAMES - 2 }, (_, i) => i + 1).filter((i) => i % step === 0)];
      if (more && !still) for (let i = phone.matches ? 88 : FRAMES; i < FRAMES + MORE; i += step) list.push(i);
      for (const i of list) {
        if (imgs[i]) continue;
        const img = new Image();
        imgs[i] = img;
        img.decoding = "async";
        img.onload = ask;
        img.src = `/media/drive/turn/${rtl ? "left" : "right"}-${String(i).padStart(3, "0")}.webp`;
      }
    };
    const draw = (want: number) => {
      let i = want;
      while (i > 0 && !ready(i)) i--;
      if (!ready(i)) i = FRAMES - 1;
      if (!ready(i) || i === drawn) return;
      drawn = i;
      ctx.clearRect(0, 0, PIC.w, PIC.h);
      ctx.drawImage(imgs[i], 0, 0);
    };

    const update = () => {
      raf = 0;
      let t = 1;
      let t2 = 0;
      let frame = FRAMES - 1;
      let move = "";
      if (!still && driveStage && body) {
        const vw = document.documentElement.clientWidth;
        const vh = driveStage.offsetHeight;
        const gone = vh - drive!.getBoundingClientRect().bottom; // scrolled since the services scene let go
        // where it parks, measured from the planner's top; and where on the screen that is when it gets there
        const from = stage.getBoundingClientRect();
        const at = place.getBoundingClientRect();
        const w = box.offsetWidth;
        const rest = { x: at.left + box.offsetLeft + w / 2, y: at.top - from.top + box.offsetTop + box.offsetHeight / 2 };
        const hold = section.offsetHeight - stage.offsetHeight;
        const pin = parseFloat(getComputedStyle(stage).top) || 0;
        const endY = hold > 0 ? rest.y + pin : 0.6 * vh;
        const length = hold > 0 ? vh - pin + hold * 0.92 : vh + rest.y - endY;
        t = clamp(gone / length);
        if (t < 1) {
          const s = driveStage.getBoundingClientRect();
          const b = body.getBoundingClientRect();
          const way = (phone.matches ? WAY.phone : WAY.wide).map(([x, y]) => [(rtl ? 1 - x : x) * vw, y * vh]);
          const x = along([b.left + b.width / 2, ...way.map((p) => p[0]), rest.x], t);
          const y = along([b.top - s.top + b.height / 2, ...way.map((p) => p[1]), endY], t);
          const k = ((b.width * PAD_W + (w - b.width * PAD_W) * smooth(t)) / w) * (1 + (phone.matches ? 0 : 0.1) * Math.sin(Math.PI * t));
          move = `translate3d(${x - rest.x}px,${y - (from.top + rest.y)}px,0) scale(${k})`;
        }
        if (t > 0.3 && !more) {
          more = true;
          load();
        }
        frame = Math.round(t * (FRAMES - 1));
        if (t === 1 && next) {
          // the second stop: centred in its space, with the wheels on the branches' row and its top level with the title
          const n = next.getBoundingClientRect();
          const w2 = Math.min(1.18 * n.width, 1.75 * n.height);
          const to = { x: n.left + n.width / 2, y: n.bottom - ((w2 * PIC.h) / PIC.w) * 0.44 };
          let x = to.x;
          let y = to.y;
          let from2 = 0;
          if (phone.matches) {
            const start = Math.min(vh, to.y - at.bottom); // not before the first stop has left the screen
            t2 = clamp((start - to.y) / (start - 0.55 * vh));
            const out = rtl ? vw + w2 * 0.5 : -w2 * 0.5;
            x = out + (to.x - out) * (1 - (1 - t2) ** 2);
            from2 = 0.5;
          } else {
            const gone2 = pin + stage.offsetHeight - section.getBoundingClientRect().bottom;
            t2 = clamp(gone2 / (to.y + gone2 - 0.42 * vh));
            if (t2 < 1) {
              const way = WAY2.map(([a, b]) => [(rtl ? 1 - a : a) * vw, b * vh]);
              x = along([rest.x, ...way.map((p) => p[0]), to.x], t2);
              y = along([rest.y + pin, ...way.map((p) => p[1]), 0.42 * vh], t2);
            }
          }
          if (t2 > 0) {
            const k = ((w + (w2 - w) * (phone.matches ? 1 : smooth(t2))) / w) * (1 + (phone.matches ? 0 : 0.08) * Math.sin(Math.PI * t2));
            move = `translate3d(${x - rest.x}px,${y - (from.top + rest.y)}px,0) scale(${k})`;
            t2 = from2 + (1 - from2) * t2;
            frame = FRAMES - 1 + Math.round(t2 * MORE);
          }
        }
      }
      const live = still || t > 0;
      draw(frame);
      const shown = live && drawn >= 0;
      box.style.visibility = shown ? "visible" : "hidden";
      if (first) first.style.visibility = shown && !still ? "hidden" : "";
      box.style.transform = move;
      box.style.willChange = move ? "transform" : "";
      // the shadow follows the outline on the ground, which opens up as the view rises a little
      const yaw = t2 > 0 ? yawAt(YAW2, t2) : yawAt(YAW, t);
      const [c, n] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))];
      const rise = 0.19 * smooth(Math.min(1, t / 0.6));
      shadow.style.transform = `translate(-50%,-50%) scale(${c + 0.42 * n},${Math.max(1, ((n + 0.42 * c) * rise * 1.69) / 0.1)})`;
      // the reflection stays behind on the services scene's floor
      const glow = still ? 0 : 0.16 * (1 - clamp(t / 0.1));
      if (glow > 0) pic.style.setProperty("-webkit-box-reflect", `below -23% linear-gradient(transparent 67%, rgb(0 0 0 / ${glow.toFixed(3)}) 88.5%, transparent 88.6%)`);
      else pic.style.removeProperty("-webkit-box-reflect");
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const setup = () => {
      const was = section.hasAttribute("data-still");
      still = lite || reduced.matches || !drive;
      section.toggleAttribute("data-still", still);
      load();
      ask();
      if (was !== still) requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    setup();
    const io = new IntersectionObserver(
      (all) => {
        if (!all.some((e) => e.isIntersecting)) return;
        near = true;
        io.disconnect();
        load();
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(section);
    if (drive) io.observe(drive);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    reduced.addEventListener("change", setup);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      reduced.removeEventListener("change", setup);
      imgs.forEach((i) => i && (i.onload = null));
      if (first) first.style.visibility = "";
    };
  }, [lite, rtl]);

  return (
    <div ref={slot} aria-hidden data-no-reveal className={`pointer-events-none relative [container-type:size] ${className}`}>
      <div ref={mover} data-turn className="invisible absolute start-[-6%] top-1/2 -mt-[calc(min(110cqw,160cqh)*0.332)] w-[min(110cqw,160cqh)]">
        <div ref={shade} className="absolute left-1/2 h-[5.4%] rounded-[50%] bg-ink-900/45 blur-md" style={{ width: `${92 / PAD_W}%`, top: `${50 + 50 / PAD_H}%` }} />
        <canvas ref={canvas} width={PIC.w} height={PIC.h} className="relative block h-auto w-full" />
      </div>
    </div>
  );
}
