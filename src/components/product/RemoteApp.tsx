"use client";

import Image from "next/image";
import { useState } from "react";
import { ContactButton } from "@/components/contact/ContactButton";
import type { Locale } from "@/lib/i18n";
import "./remote-app.css";

/*
 * iControlRemote on the iControl page: what the app does on one half, the app on a phone over an aerial of pivots on the
 * other. The screens are the app's own App Store screenshots, shown exactly as they are: don't redraw or cover them.
 */
type Screen = "status" | "readings" | "alerts" | "pump";

const APP_STORE = "https://apps.apple.com/app/icontrolremote/id6744109244";
const COPY: { id: Screen; en: [string, string]; ar: [string, string] }[] = [
  { id: "status", en: ["Start and stop it", "See the pivot on the map, then start it, stop it or put it on a calendar."], ar: ["شغّله وأوقفه", "شاهد المحور على الخريطة، ثم شغّله أو أوقفه أو برمجه على التقويم."] },
  { id: "readings", en: ["Read it from anywhere", "Pressure, speed, angle, signal and running hours, all in one list."], ar: ["اقرأ بياناته من أي مكان", "الضغط والسرعة والزاوية والإشارة وساعات التشغيل في قائمة واحدة."] },
  { id: "alerts", en: ["Hear about problems first", "Get an alert for low pressure, lost power or a cut cable."], ar: ["اعرف بالمشكلة أولاً", "يصلك تنبيه عند انخفاض الضغط أو انقطاع الكهرباء أو قطع الكابل."] },
  { id: "pump", en: ["Run the pump too", "With the pump option fitted, start it and watch its pressure on the same phone."], ar: ["شغّل المضخة أيضاً", "مع خيار المضخة، شغّلها وراقب ضغطها من الهاتف نفسه."] },
];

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
        {COPY.map((c) => (
          <Image
            key={c.id}
            src={`/media/app/icontrolremote-${c.id}.webp`}
            alt={c.id === screen ? alt : ""}
            aria-hidden={c.id !== screen}
            fill
            unoptimized
            className={`transition-opacity duration-300 motion-reduce:transition-none ${c.id === screen ? "" : "opacity-0"}`}
          />
        ))}
        {/* sits in the blank gap between the clock and the battery */}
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
        <h2 className="h2 max-w-[12ch] lg:[@media(max-height:760px)]:text-[44px]" style={{ color }}>{ar ? "شغّل المحور من هاتفك" : "Run the pivot from your phone"}</h2>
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
        <div className="w-[min(300px,82vw)] [container-type:inline-size] lg:w-[min(350px,calc((100svh-112px)*0.476))]">
          <Phone screen={screen} alt={`iControlRemote: ${now[lang][0]}`} />
        </div>
      </div>
    </section>
  );
}
