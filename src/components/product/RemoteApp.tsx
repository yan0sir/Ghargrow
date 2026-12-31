"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ContactButton } from "@/components/contact/ContactButton";
import type { Locale } from "@/lib/i18n";
import "./remote-app.css";

/*
 * iControlRemote on the iControl page: four jobs on one half, the same screen on a computer and a phone on the other.
 * The screens are captures of the demo account at icontrolremote.com: show them as they are, don't redraw them.
 */
type Screen = "status" | "schedule" | "alerts" | "pump";

const APP_STORE = "https://apps.apple.com/app/icontrolremote/id6744109244";
const COPY: { id: Screen; en: [string, string]; ar: [string, string] }[] = [
  { id: "status", en: ["See it and start it", "The pivot on the map with its speed, angle and signal. Start it, stop it or turn it around."], ar: ["شاهده وشغّله", "المحور على الخريطة مع السرعة والزاوية والإشارة. شغّله أو أوقفه أو اعكس اتجاهه."] },
  { id: "schedule", en: ["Set the week", "Pick a time and the days, and the pivot starts on its own."], ar: ["برمج الأسبوع", "اختر الوقت والأيام، ويبدأ المحور من تلقاء نفسه."] },
  { id: "alerts", en: ["Choose your alerts", "Decide what matters: a stop, low pressure, lost power or a cut cable."], ar: ["اختر تنبيهاتك", "حدّد ما يهمك: التوقف أو انخفاض الضغط أو انقطاع الكهرباء أو قطع الكابل."] },
  { id: "pump", en: ["Run the pump too", "With the pump option fitted, start it and watch its pressure from the same place."], ar: ["شغّل المضخة أيضاً", "مع خيار المضخة، شغّلها وراقب ضغطها من المكان نفسه."] },
];

/*
 * What each screen shows, in three points. `desk` and `phone` are the part of each picture that stays bright while the rest
 * goes darker: left, top, width and height as shares of the picture. `scrolled` shows the phone further down the same page.
 */
type Box = [left: number, top: number, width: number, height: number];
type Point = { desk: Box; phone: Box; scrolled?: true; en: [string, string]; ar: [string, string] };
const POINTS: Record<Screen, Point[]> = {
  status: [
    { desk: [0.003, 0.06, 0.658, 0.505], phone: [0.025, 0.338, 0.95, 0.447], en: ["Where it is", "The arm is at 180°, drawn on a satellite map of the field."], ar: ["أين هو الآن", "الذراع عند 180°، مرسومة على صورة الحقل من القمر الصناعي."] },
    { desk: [0.352, 0.666, 0.296, 0.334], phone: [0.083, 0.577, 0.834, 0.286], scrolled: true, en: ["How it is doing", "Cable, power and GPS are OK, and it has run for 2,686 hours."], ar: ["كيف حاله", "الكابل والكهرباء وGPS سليمة، وقد عمل 2,686 ساعة."] },
    { desk: [0.677, 0.16, 0.32, 0.36], phone: [0.025, 0.792, 0.95, 0.176], en: ["Start, stop, reverse", "One tap each. Green shows what is on: here it is off, set to reverse."], ar: ["تشغيل وإيقاف وعكس", "ضغطة واحدة لكل منها. الأخضر هو الوضع الحالي: هنا متوقف واتجاهه معكوس."] },
  ],
  schedule: [
    { desk: [0.004, 0.168, 0.162, 0.07], phone: [0.04, 0.439, 0.94, 0.052], en: ["Choose the job", "Each line is one job. The first one here starts the pivot."], ar: ["اختر المهمة", "كل سطر مهمة واحدة. الأول هنا يشغّل المحور."] },
    { desk: [0.17, 0.165, 0.562, 0.076], phone: [0.03, 0.502, 0.955, 0.127], en: ["Choose the time and days", "This one runs at 09:00, every day of the week."], ar: ["اختر الوقت والأيام", "هذه المهمة تبدأ الساعة 09:00 كل أيام الأسبوع."] },
    { desk: [0, 0.16, 0.74, 0.67], phone: [0.03, 0.434, 0.955, 0.566], en: ["Add up to six", "Fill in the lines you need, then send them to the pivot."], ar: ["أضف حتى ست مهام", "املأ الأسطر التي تحتاجها، ثم أرسلها إلى المحور."] },
  ],
  alerts: [
    { desk: [0.002, 0.146, 0.16, 0.72], phone: [0.03, 0.42, 0.26, 0.58], en: ["14 things to watch", "Pressure, power, GPS, battery, a cut cable, lost contact and more."], ar: ["14 أمراً للمراقبة", "الضغط والكهرباء وGPS والبطارية وقطع الكابل وانقطاع الاتصال وغيرها."] },
    { desk: [0.328, 0.146, 0.558, 0.72], phone: [0.295, 0.43, 0.65, 0.57], en: ["Four levels", "Set each one to none, info, low or high."], ar: ["أربعة مستويات", "اضبط كل واحد على: بلا، معلومة، منخفض أو مرتفع."] },
    { desk: [0.002, 0.148, 0.884, 0.048], phone: [0.03, 0.42, 0.915, 0.053], en: ["An example", "On this pivot a stop is set to high, and the rest are off."], ar: ["مثال", "في هذا المحور التوقف مضبوط على مرتفع، والبقية مطفأة."] },
  ],
  pump: [
    { desk: [0.3, 0.2, 0.405, 0.585], phone: [0.095, 0.25, 0.8, 0.51], en: ["Pressure now", "The needle shows it live. This demo pump is off, so it reads 0 bar."], ar: ["الضغط الآن", "يعرضه المؤشر مباشرة. مضخة العرض متوقفة، لذلك يقرأ 0 بار."] },
    { desk: [0.3, 0.32, 0.13, 0.45], phone: [0.095, 0.395, 0.27, 0.285], en: ["Low, right or high", "Orange is low, green is the working range and red is high."], ar: ["منخفض أو مناسب أو مرتفع", "البرتقالي منخفض، والأخضر نطاق العمل، والأحمر مرتفع."] },
    { desk: [0.338, 0.79, 0.326, 0.21], phone: [0.04, 0.775, 0.93, 0.21], en: ["By hand or automatic", "Start and stop it yourself, or set a pressure. Here it is 2.6 bar."], ar: ["يدوياً أو تلقائياً", "شغّلها وأوقفها بنفسك، أو حدّد ضغطاً. هنا 2.6 بار."] },
  ],
};

/* every screen stays loaded, so switching is instant */
type Shot = Screen | "readings";
const SHOTS: Record<"desktop" | "phone", Shot[]> = {
  desktop: ["status", "schedule", "alerts", "pump"],
  phone: ["status", "readings", "schedule", "alerts", "pump"],
};
function Screens({ kind, shot, light, alt }: { kind: "desktop" | "phone"; shot: Shot; light?: Box; alt: string }) {
  const [left, top, width, height] = (light ?? [0, 0, 1, 1]).map((v) => `${v * 100}%`);
  return (
    <>
      {SHOTS[kind].map((id) => (
        <Image
          key={id}
          src={`/media/app/icr-${kind}-${id}.webp`}
          alt={id === shot ? alt : ""}
          aria-hidden={id !== shot}
          fill
          unoptimized
          className={`transition-opacity duration-300 motion-reduce:transition-none ${id === shot ? "" : "opacity-0"}`}
        />
      ))}
      {/* clear in the middle; its wide shadow darkens everything around it */}
      <span className="rd-light" style={{ left, top, width, height }} />
    </>
  );
}

function Phone({ shot, light, alt }: { shot: Shot; light?: Box; alt: string }) {
  return (
    <div className="rp-phone">
      {/* action button, volume up, volume down, then the side button */}
      <span className="rp-side rp-left" style={{ top: "20.6%", height: "4.5%" }} />
      <span className="rp-side rp-left" style={{ top: "28.6%", height: "7.4%" }} />
      <span className="rp-side rp-left" style={{ top: "38.1%", height: "7.4%" }} />
      <span className="rp-side rp-right" style={{ top: "31.1%", height: "11.7%" }} />
      <span className="rp-band" style={{ top: "10.5%" }} />
      <span className="rp-band" style={{ bottom: "10.5%" }} />
      <div className="rp-screen">
        <Screens kind="phone" shot={shot} light={light} alt={alt} />
        {/* sits in the blank strip above the app */}
        <span className="rp-island" />
      </div>
    </div>
  );
}

export function RemoteApp({ lang, color }: { lang: Locale; color: string }) {
  const ar = lang === "ar";
  const [screen, setScreen] = useState<Screen>("status");
  const now = COPY.find((c) => c.id === screen)!;

  /* the demo starts on the whole screen, then goes through the points by itself until someone picks one */
  const [point, setPoint] = useState<number | null>(null);
  const [auto, setAuto] = useState(true);
  const demo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const seen = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (e.isIntersecting) timer = window.setTimeout(() => setPoint((p) => (p === null ? 0 : p === 2 ? null : p + 1)), point === null ? 2200 : 5000);
      },
      { threshold: 0.4 },
    );
    seen.observe(demo.current!);
    return () => {
      clearTimeout(timer);
      seen.disconnect();
    };
  }, [auto, point, screen]);
  const show = (id: Screen) => {
    setScreen(id);
    setPoint(null);
    setAuto(true);
  };
  const pick = (i: number) => {
    setAuto(false);
    setPoint(!auto && point === i ? null : i);
  };
  const lit = point === null ? undefined : POINTS[screen][point];

  return (
    <section id="icontrolremote" className="grid bg-sand-50 lg:min-h-svh lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
      <div className="flex flex-col justify-end px-[var(--gutter)] pt-14 pb-6 lg:pt-[max(var(--below-nav),calc((100svh-690px)/2))] lg:pb-0 lg:ps-[max(var(--gutter),calc((100vw-1440px)/2+var(--gutter)))] lg:pe-14 lg:[@media(max-height:760px)]:pt-[calc(var(--nav)+20px)]">
        <h2 className="h2 max-w-[12ch] lg:[@media(max-height:760px)]:text-[44px]" style={{ color }}>{ar ? "شغّل المحور من أي مكان" : "Run the pivot from anywhere"}</h2>
        <p className="mt-5 max-w-[500px] lg:[@media(max-height:760px)]:mt-3 text-[17px] leading-[1.55] text-ink-900/85">
          {ar
            ? "يربط iControlRemote محورك بهاتفك أو جهازك اللوحي أو حاسوبك، ويعمل مع اللوحة التي لديك."
            : "iControlRemote links your pivot to your phone, tablet or computer, and works with the panel you already have."}
        </p>

        <ul className="mt-7 grid max-w-[560px] lg:[@media(max-height:760px)]:mt-4 grid-cols-2 gap-2 lg:block lg:border-b lg:border-ink-900/15">
          {COPY.map((c) => {
            const on = c.id === screen;
            return (
              <li key={c.id} className="lg:border-t lg:border-ink-900/15">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => show(c.id)}
                  className={`h-full min-h-14 w-full border px-3 py-2 text-start transition-colors lg:rounded-none lg:border-0 lg:border-s-4 lg:px-5 lg:[@media(max-height:760px)]:py-2 lg:py-3 ${on ? "border-green-700 bg-green-700 text-sand-50 lg:bg-transparent lg:text-ink-900" : "border-ink-900/20 text-ink-900 hover:bg-sand-100 lg:border-transparent"}`}
                >
                  <span className="block text-[16px] leading-tight font-medium lg:text-[20px]">{c[lang][0]}</span>
                  {on && <span className="mt-1.5 hidden max-w-[440px] text-[16px] leading-[1.5] text-ink-900/80 lg:block">{c[lang][1]}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        <p aria-live="polite" className="mt-4 min-h-[3em] text-[16px] leading-[1.5] text-ink-900/80 lg:hidden">{now[lang][1]}</p>
      </div>

      {/* on phones this comes after the mockup, so the four choices sit right above it */}
      <div className="order-last px-[var(--gutter)] py-10 lg:order-none lg:col-start-1 lg:row-start-2 lg:pt-6 lg:pb-6 lg:ps-[max(var(--gutter),calc((100vw-1440px)/2+var(--gutter)))] lg:pe-14 lg:[@media(max-height:760px)]:pt-4 lg:[@media(max-height:760px)]:pb-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <ContactButton topic={{ label: "iControlRemote", kind: "quote" }}>{ar ? "اسأل عن iControlRemote" : "Ask about iControlRemote"}</ContactButton>
          <a href={APP_STORE} target="_blank" rel="noopener noreferrer" className="py-3 text-[16px] font-medium text-ink-900 underline underline-offset-4 hover:text-green-700">
            {ar ? "التطبيق على App Store" : "See it on the App Store"}
          </a>
        </div>
        <p className="mt-5 max-w-[520px] text-[14px] lg:[@media(max-height:760px)]:mt-3 leading-[1.5] text-ink-900/70">
          {ar
            ? "تعرض الشاشات محوراً تجريبياً. يحتاج إلى تغطية هاتف محمول عند البرج الأخير. قراءة الضغط تتطلب الحساس الاختياري، وعكس الاتجاه يتطلب خيار العكس الآلي في اللوحة."
            : "Screens show a demo pivot. Needs mobile coverage at the last tower. Pressure readings need the optional sensor, and reversing needs the panel's auto-reverse option."}
        </p>
      </div>

      <div className="relative isolate grid place-items-center overflow-hidden px-6 py-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-[var(--below-nav)] lg:pb-6">
        <Image src="/media/img/pivot-circles.webp" alt="" fill sizes="(max-width:1024px) 100vw, 50vw" className="-z-10 object-cover" />
        {/* the computer; under it what you are looking at, and the phone, standing over the computer's corner */}
        <div ref={demo} className="rd-pair">
          <div className="rd-desk">
            <div className="rd-screen">
              <Screens kind="desktop" shot={screen} light={lit?.desk} alt={ar ? `iControlRemote على الحاسوب: ${now.ar[0]}` : `iControlRemote on a computer: ${now.en[0]}`} />
            </div>
          </div>
          <div className="rd-foot" />
          <div className="rd-row">
            <ul className="rd-points">
              {POINTS[screen].map((p, i) => (
                <li key={p.en[0]}>
                  <button type="button" aria-pressed={point === i} onClick={() => pick(i)} className="rd-point">
                    <span className="block text-[16px] leading-[1.3] font-medium">{p[lang][0]}</span>
                    {point === i && <span className="mt-0.5 block text-[14px] leading-[1.4] text-ink-900/80">{p[lang][1]}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <div className="rd-phone">
              <Phone shot={lit?.scrolled ? "readings" : screen} light={lit?.phone} alt={ar ? `iControlRemote على الهاتف: ${now.ar[0]}` : `iControlRemote on a phone: ${now.en[0]}`} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
