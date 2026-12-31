"use client";

import Image from "next/image";
import { useState } from "react";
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

/* every screen stays loaded, so switching is instant */
function Screens({ kind, screen, alt }: { kind: "desktop" | "phone"; screen: Screen; alt: string }) {
  return COPY.map((c) => (
    <Image
      key={c.id}
      src={`/media/app/icr-${kind}-${c.id}.webp`}
      alt={c.id === screen ? alt : ""}
      aria-hidden={c.id !== screen}
      fill
      unoptimized
      className={`transition-opacity duration-300 motion-reduce:transition-none ${c.id === screen ? "" : "opacity-0"}`}
    />
  ));
}

function Phone({ screen, alt }: { screen: Screen; alt: string }) {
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
        <Screens kind="phone" screen={screen} alt={alt} />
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

  return (
    <section id="icontrolremote" className="grid bg-sand-50 lg:min-h-svh lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
      <div className="flex flex-col justify-end px-[var(--gutter)] pt-14 pb-6 lg:pt-[max(84px,calc((100svh-690px)/2))] lg:pb-0 lg:ps-[max(var(--gutter),calc((100vw-1440px)/2+var(--gutter)))] lg:pe-14 lg:[@media(max-height:760px)]:pt-[74px]">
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
                  onClick={() => setScreen(c.id)}
                  className={`h-full min-h-14 w-full border px-3 py-2 text-start transition-colors lg:border-0 lg:border-s-4 lg:px-5 lg:[@media(max-height:760px)]:py-2 lg:py-3 ${on ? "border-green-700 bg-green-700 text-sand-50 lg:bg-transparent lg:text-ink-900" : "border-ink-900/20 text-ink-900 hover:bg-sand-100 lg:border-transparent"}`}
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

      <div className="relative isolate grid place-items-center overflow-hidden px-6 py-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-[84px] lg:pb-6">
        <Image src="/media/img/pivot-circles.webp" alt="" fill sizes="(max-width:1024px) 100vw, 50vw" className="-z-10 object-cover" />
        {/* the computer, with the phone standing over its lower corner */}
        <div dir="ltr" className="rd-pair">
          <div className="rd-desk">
            <div className="rd-screen">
              <Screens kind="desktop" screen={screen} alt={ar ? `iControlRemote على الحاسوب: ${now.ar[0]}` : `iControlRemote on a computer: ${now.en[0]}`} />
            </div>
          </div>
          <div className="rd-foot" />
          <div className="rd-phone">
            <Phone screen={screen} alt={ar ? `iControlRemote على الهاتف: ${now.ar[0]}` : `iControlRemote on a phone: ${now.en[0]}`} />
          </div>
        </div>
      </div>
    </section>
  );
}
