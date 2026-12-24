"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/components/providers/SiteProvider";
import { Btn } from "@/components/ui/Btn";
import { ContactButton } from "@/components/contact/ContactButton";
import { brands, products } from "@/content/catalog";
import { href } from "@/lib/i18n";
import { IconArrow } from "@/components/ui/Icons";
import { LAST_STOP, mountChain } from "./chainScene";

/**
 * Home hero: alfalfa land that fills the screen, with only the pivot on it at first. Scrolling brings the other machines
 * in one by one, each at its job, with what goes in ahead of it and what comes out behind it; the last view shows all of
 * them at work. The stage then stays put while the next section slides up over it.
 */
type T = { en: string; ar: string };
const STEPS: { product: string; verb: T; body: T; before: T; after: T }[] = [
  {
    product: "western-center-pivot",
    verb: { en: "Water", ar: "الري" },
    body: {
      en: "The pivot rolls across the field and rains evenly under every span. Dry sand turns into soil the alfalfa can grow in.",
      ar: "يسير المحور عبر الحقل ويمطر بالتساوي تحت كل امتداد، فتتحول الرمال الجافة إلى تربة ينمو فيها البرسيم.",
    },
    before: { en: "Dry soil", ar: "تربة جافة" },
    after: { en: "Growing alfalfa", ar: "برسيم ينمو" },
  },
  {
    product: "claas-disco-9300",
    verb: { en: "Mow", ar: "الحشّ" },
    body: {
      en: "One mower in front and two behind cut a strip about nine metres wide in a single pass, and lay the crop down in rows to dry.",
      ar: "محشة أمامية واثنتان خلفيتان تقص شريطاً بعرض تسعة أمتار تقريباً في مرور واحد، وتترك المحصول في صفوف ليجف.",
    },
    before: { en: "Standing crop", ar: "محصول قائم" },
    after: { en: "Three cut rows", ar: "ثلاثة صفوف مقصوصة" },
  },
  {
    product: "claas-liner-2800",
    verb: { en: "Rake", ar: "التجميع" },
    body: {
      en: "Two turning rotors sweep the dried rows gently into the middle, so the baler has one clean row to follow.",
      ar: "دوّاران يجمعان الصفوف الجافة برفق نحو الوسط، ليجد المكبس صفاً واحداً نظيفاً يتبعه.",
    },
    before: { en: "Three loose rows", ar: "ثلاثة صفوف متفرقة" },
    after: { en: "One row", ar: "صف واحد" },
  },
  {
    product: "claas-markant-650",
    verb: { en: "Bale", ar: "الكبس" },
    body: {
      en: "The baler lifts the row, presses it and ties it into small square bales that are easy to carry and easy to sell.",
      ar: "يرفع المكبس الصف ويضغطه ويربطه في بالات مربعة صغيرة سهلة الحمل وسهلة البيع.",
    },
    before: { en: "Loose hay", ar: "دريس سائب" },
    after: { en: "Tied bales", ar: "بالات مربوطة" },
  },
  {
    product: "arcusin-autostack-xp",
    verb: { en: "Collect", ar: "الجمع" },
    body: {
      en: "One driver picks up every bale without leaving the cab. The machine packs them into a tight stack and clears the field for the next crop.",
      ar: "سائق واحد يجمع كل البالات دون مغادرة المقصورة، وترصّها الآلة في كتلة محكمة وتخلي الحقل للموسم التالي.",
    },
    before: { en: "Bales on the ground", ar: "بالات على الأرض" },
    after: { en: "Clear field", ar: "حقل خالٍ" },
  },
];
/** the last view, once every machine is in */
const ALL = {
  title: { en: "The Full Harvest", ar: "الحصاد كاملاً" },
  body: {
    en: "From dry soil to stacked bales, every machine on this field comes from Ghargrow, with the parts and service to keep it working.",
    ar: "من التربة الجافة إلى البالات المرصوصة، كل آلة في هذا الحقل من غرغار، مع قطع الغيار والصيانة لتبقى تعمل.",
  },
};
const N = LAST_STOP;
/** the pinned scroll, in screens; the last one is the next section sliding over */
const LEN = 7.6;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

export function FieldChainHero() {
  const { d, lang, lite, lenis } = useSite();
  const root = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** where the scroll is on the chain: 0 the whole block, 1–5 the machines */
  const pos = useRef(0);
  const jump = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    if (lite) return;
    const el = root.current!,
      canvas = canvasRef.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let chain: ReturnType<typeof mountChain>;
    try {
      chain = mountChain(canvas);
    } catch {
      return; // no WebGL: the photo stays
    }
    const all = (sel: string) => Array.from(el.querySelectorAll<HTMLElement>(sel));
    const steps = all("[data-step]"),
      pins = all("[data-pin]"),
      dots = all("[data-dot]"),
      rail = el.querySelector<HTMLElement>("[data-rail]")!;
    const halves = new Map<HTMLElement, number>(); // label half widths
    const measure = () => halves.clear();
    window.addEventListener("resize", measure);
    let raf = 0,
      visible = true,
      sp = pos.current;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const show = (n: HTMLElement, o: number) => {
      n.style.opacity = String(o);
      n.style.visibility = o > 0.01 ? "visible" : "hidden";
    };
    let before = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(100, now - before);
      before = now;
      if (!visible) return;
      sp += (pos.current - sp) * (1 - Math.pow(0.91, dt / 16.7));
      if (Math.abs(pos.current - sp) < 0.0004) sp = pos.current;
      const desktop = window.innerWidth >= 768;
      const dir = document.documentElement.dir === "rtl" ? -1 : 1;
      const at = Math.round(sp),
        near = 1 - smooth(0.2, 0.42, Math.abs(sp - at)); // 1 while the camera rests at a stop
      // the scene keeps clear of the words: to the end side on desktop, above them on phones
      const cx = desktop ? 0.5 + dir * 0.13 : 0.5;
      const cy = desktop ? 0.45 : 0.25 + 0.11 * clamp(sp);
      const f = Math.floor(sp) + smooth(0.04, 0.96, sp - Math.floor(sp));
      const pts = chain.update(f, still ? 0 : now / 1000, cx, cy, dir < 0);
      if (chain.ready()) canvas.dataset.ready = "1";
      steps.forEach((n, i) => {
        const o = at === i + 1 ? near : 0;
        show(n, o);
        n.style.transform = `translate3d(0, ${(1 - o) * 20}px, 0)`;
      });
      pins.forEach((n) => {
        const p = pts.find((x) => x.id === n.dataset.pin)!;
        const own = Number(p.id.slice(-1));
        const first = p.id[0] === "m";
        const o = first ? at === N ? near : 0 : at === own ? near : 0;
        const inside = p.x > 8 && p.x < canvas.clientWidth - 8;
        show(n, canvas.dataset.ready && inside ? o : 0);
        n.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
        // the label slides along its leader's end rather than leave the screen
        const box = n.querySelector<HTMLElement>("[data-label]")!;
        if (o > 0) {
          const half = (halves.get(box) ?? halves.set(box, box.offsetWidth / 2).get(box)!) + 12;
          box.style.marginLeft = `${Math.max(half, Math.min(canvas.clientWidth - half, p.x)) - p.x}px`;
        }
      });
      show(rail, smooth(0.5, 0.9, sp));
      dots.forEach((n, i) => (n.ariaCurrent = at === i + 1 ? "step" : null));
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", measure);
      chain.dispose();
      delete canvas.dataset.ready;
    };
  }, [lite]);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      gsap.from(q("[data-rise]"), { y: 40, opacity: 0, duration: 1.1, stagger: 0.12, delay: 0.2 });
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (lite) return;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: `+=${LEN * 100}%`,
            pin: q("[data-stage]")[0],
            scrub: true,
            onUpdate: (st) => {
              document.documentElement.toggleAttribute("data-on-land", st.progress < 0.985);
              // reaches the last machine a little before the next section starts to cover it
              pos.current = Math.min(N, (st.progress * LEN) / ((LEN - 1.35) / N));
            },
          },
        });
        tl.to(q("[data-copy]"), { autoAlpha: 0, y: -40, duration: 0.45 }, 0).to({}, { duration: LEN - 0.45 });
        jump.current = (i) => {
          const st = tl.scrollTrigger!;
          const top = st.start + ((i * ((LEN - 1.35) / N)) / LEN) * (st.end - st.start);
          if (lenis.current) lenis.current.scrollTo(top, { duration: 1.8, force: true });
          else window.scrollTo({ top, behavior: "smooth" });
        };
        document.documentElement.toggleAttribute("data-on-land", window.scrollY < tl.scrollTrigger!.end); // the logo goes all white
        const next = root.current!.nextElementSibling as HTMLElement | null;
        if (next) Object.assign(next.style, { marginTop: "-100svh", position: "relative", zIndex: "30" });
        return () => {
          document.documentElement.removeAttribute("data-on-land");
          if (next) Object.assign(next.style, { marginTop: "", position: "", zIndex: "" });
        };
      });
    },
    { scope: root, dependencies: [lite, lenis] },
  );

  return (
    <section ref={root} className="relative">
      <div data-stage className="relative h-svh w-full overflow-hidden bg-[#6f8440] text-sand-50">
        {lite ? (
          <div aria-hidden className="absolute inset-x-0 top-0 h-[52%] bg-[url(/media/img/disco-field.webp)] bg-cover bg-center md:inset-y-0 md:start-[46%] md:h-full" />
        ) : (
          <canvas
            ref={canvasRef}
            data-tone="dark"
            role="img"
            aria-label={lang === "ar" ? "حقل برسيم ثلاثي الأبعاد تعمل عليه آلات الري والحشّ والتجميع والكبس وجمع البالات" : "3D alfalfa field with machines watering, mowing, raking, baling and collecting bales"}
            className="absolute inset-0 size-full opacity-0 transition-opacity duration-700 data-[ready]:opacity-100"
          />
        )}

        {/* shade behind the logo and under the words, on the start side */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-green-900/60 to-transparent md:end-auto md:h-52 md:w-[520px] md:bg-[radial-gradient(ellipse_100%_100%_at_0_0,rgb(20_34_10/.75),transparent)] md:rtl:bg-[radial-gradient(ellipse_100%_100%_at_100%_0,rgb(20_34_10/.9),rgb(20_34_10/.6)_45%,transparent)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] bg-linear-to-t from-green-900/95 via-green-900/70 to-transparent md:inset-y-0 md:end-auto md:h-full md:w-[62%] md:bg-[radial-gradient(ellipse_100%_95%_at_0_100%,rgb(20_34_10/.82),rgb(20_34_10/.5)_45%,transparent_75%)] md:rtl:bg-[radial-gradient(ellipse_100%_95%_at_100%_100%,rgb(20_34_10/.82),rgb(20_34_10/.5)_45%,transparent_75%)]" />

        <div data-copy className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-end px-[var(--gutter)] pb-24 md:w-[52%] md:pb-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          <h1 data-rise className="display-xl max-w-[10ch] text-sand-50!">
            {lang === "ar" ? "ازرع بثقة" : "Grow with Trust"}
          </h1>
          <p data-rise className="lead mt-5 max-w-md text-sand-50/90">
            {d.home.heroLine}
          </p>
          <div data-rise className="mt-7 flex flex-wrap gap-3">
            <Btn href={href("/products", lang)} variant="primary">
              {d.cta.explore}
            </Btn>
            <ContactButton variant="light">{d.nav.talk}</ContactButton>
          </div>
        </div>

        {!lite && (
          <>
            {/* what the machine is for, one at a time */}
            {STEPS.map((s) => {
              const p = products.find((x) => x.slug === s.product)!;
              return (
                <div key={s.product} data-step className="invisible absolute inset-x-[var(--gutter)] bottom-[84px] z-20 opacity-0 md:end-auto md:bottom-[116px] md:w-[min(400px,30vw)]">
                  <div>
                    <h2 className="h2 text-sand-50!">{s.verb[lang]}</h2>
                    <p className="mt-3 text-[16px] leading-[1.45] text-pretty text-sand-50/90 md:mt-4 md:text-[17px]">{s.body[lang]}</p>
                    <Link href={href(`/products/${p.category}/${p.slug}`, lang)} className="group mt-4 inline-flex items-center gap-2.5 border-b border-sand-50/70 pb-1 text-[16px] font-medium text-sand-50 transition-colors hover:border-sand-50 md:mt-5">
                      {p.name}
                      <IconArrow className="size-4 rtl:-scale-x-100" />
                    </Link>
                  </div>
                </div>
              );
            })}

            <div data-step className="invisible absolute inset-x-[var(--gutter)] bottom-[84px] z-20 opacity-0 md:end-auto md:bottom-[116px] md:w-[min(440px,34vw)]">
              <h2 className="h2 text-sand-50!">{ALL.title[lang]}</h2>
              <p className="mt-3 text-[16px] leading-[1.45] text-pretty text-sand-50/90 md:mt-4 md:text-[17px]">{ALL.body[lang]}</p>
              <div className="mt-5">
                <Btn href={href("/products", lang)} variant="primary">
                  {d.cta.explore}
                </Btn>
              </div>
            </div>

            {/* labels pinned to the land: before and after at each stop, the machines' names in the last view */}
            <div className="pointer-events-none absolute inset-0 z-10">
              {STEPS.map((s, i) => {
                const p = products.find((x) => x.slug === s.product)!;
                return (
                  <div key={s.product}>
                    <div data-pin={`m${i + 1}`} className="invisible absolute top-0 left-0 opacity-0">
                      <button
                        data-label
                        type="button"
                        onClick={() => jump.current(i + 1)}
                        className="pointer-events-auto absolute bottom-0 left-0 -translate-x-1/2 bg-ink-900 px-2.5 py-1 text-[13px] leading-snug font-medium whitespace-nowrap text-sand-50 transition-colors hover:bg-green-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
                      >
                        {s.verb[lang]}
                        <span className="ms-2 hidden font-normal text-sand-50/70 md:inline">{p.name}</span>
                      </button>
                    </div>
                    {(["in", "out"] as const).map((k) => (
                      <div key={k} data-pin={`${k}${i + 1}`} className="invisible absolute top-0 left-0 opacity-0">
                        {/* a thin leader down from the spot, clear of the machine behind it */}
                        <span className="absolute top-0 left-0 h-7 w-px bg-sand-50 shadow-[0_0_4px_rgb(20_34_10/.7)] md:h-12" />
                        <span className="absolute -top-[3px] -left-[3px] size-[7px] bg-sand-50 shadow-[0_0_4px_rgb(20_34_10/.7)]" />
                        <span data-label className={`absolute top-7 left-0 -translate-x-1/2 px-2.5 py-1 text-[13px] leading-snug font-medium whitespace-nowrap md:top-12 md:text-[14px] ${k === "in" ? "border border-sand-50 bg-sand-50 text-ink-900" : "border border-sand-50 bg-green-700 text-sand-50"}`}>
                          {(k === "in" ? s.before : s.after)[lang]}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            {/* each machine's name plate, at its own stop */}
            <div className="pointer-events-none absolute inset-0 z-10">
              {STEPS.map((s, i) => {
                const p = products.find((x) => x.slug === s.product)!;
                const brand = brands[p.brand];
                // the CLAAS and Western logos are long and cut to their edges, Arcusin's has room round it
                const logo = p.brand === "arcusin" ? "h-8 md:h-10" : "h-3 md:h-4";
                return (
                  <div key={s.product} data-pin={`id${i + 1}`} className="invisible absolute top-0 left-0 opacity-0">
                    <span className="absolute bottom-0 left-0 h-7 w-px bg-sand-50 shadow-[0_0_4px_rgb(20_34_10/.7)] md:h-10" />
                    <div data-label dir="ltr" className="absolute bottom-7 left-0 flex h-10 w-max -translate-x-1/2 items-center gap-2.5 bg-sand-50 px-3 whitespace-nowrap text-ink-900 md:bottom-10 md:h-12">
                      <Image src={brand.logo!} alt={brand.name} width={600} height={120} className={`w-auto max-w-none shrink-0 ${logo}`} />
                      <span className="border-s border-ink-900/20 ps-2.5 text-[13px] font-medium md:text-[14px]">{p.name.replace(`${brand.name.split(" ")[0]} `, "")}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* the five jobs in order; press one to go to it */}
            <div data-rail className="invisible absolute start-[var(--gutter)] bottom-5 z-20 flex gap-4 opacity-0 md:bottom-10 md:gap-6">
              {STEPS.map((s, i) => (
                <button
                  key={s.product}
                  data-dot
                  type="button"
                  onClick={() => jump.current(i + 1)}
                  className="border-b-2 border-transparent py-1.5 text-[14px] text-sand-50/70 transition-colors hover:text-sand-50 focus-visible:outline-2 focus-visible:outline-sand-50 aria-[current=step]:border-sand-50 aria-[current=step]:text-sand-50 md:text-[15px]"
                >
                  {s.verb[lang]}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
