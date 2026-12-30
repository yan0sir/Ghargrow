"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ContactButton } from "@/components/contact/ContactButton";
import type { Locale } from "@/lib/i18n";
import "./remote-app.css";

/*
 * iControlRemote on the iControl page: what the app does on one half, a working phone over an aerial of pivots on the
 * other. The screens are redrawn from the real app (App Store, v1.0.4) and its operation manual, with sample data;
 * the app itself is in English only, so the phone stays English and left-to-right on the Arabic page.
 * Pivot line colours follow the manual: black = stopped, green = running dry, blue = running with water.
 */
type Screen = "status" | "readings" | "alerts" | "pump";

const APP_STORE = "https://apps.apple.com/app/icontrolremote/id6744109244";
const COPY: { id: Screen; en: [string, string]; ar: [string, string] }[] = [
  { id: "status", en: ["Start, stop and steer", "See the pivot on the map, then start it, stop it, reverse it or change its speed."], ar: ["شغّل وأوقف ووجّه", "شاهد المحور على الخريطة، ثم شغّله أو أوقفه أو اعكس اتجاهه أو غيّر سرعته."] },
  { id: "readings", en: ["Read it from anywhere", "Pressure, speed, angle, signal and running hours, all in one list."], ar: ["اقرأ بياناته من أي مكان", "الضغط والسرعة والزاوية والإشارة وساعات التشغيل في قائمة واحدة."] },
  { id: "alerts", en: ["Hear about problems first", "Get an alert for low pressure, lost power or a cut cable."], ar: ["اعرف بالمشكلة أولاً", "يصلك تنبيه عند انخفاض الضغط أو انقطاع الكهرباء أو قطع الكابل."] },
  { id: "pump", en: ["Run the pump too", "With the pump option fitted, start it and watch its pressure on the same phone."], ar: ["شغّل المضخة أيضاً", "مع خيار المضخة، شغّلها وراقب ضغطها من الهاتف نفسه."] },
];

const Play = () => <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d="M3 1.5v13l11-6.5z" /></svg>;
const Square = () => <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d="M2 2h12v12H2z" /></svg>;

/** a point on the gauge: 0 to 16 bar over 240 degrees */
const polar = (bar: number, r: number) => {
  const a = ((bar / 16) * 240 - 210) * (Math.PI / 180);
  return [(120 + r * Math.cos(a)).toFixed(2), (112 + r * Math.sin(a)).toFixed(2)];
};
const arc = (a: number, b: number) => `M${polar(a, 84)} A84 84 0 0 1 ${polar(b, 84)}`;

function Phone({ screen, go }: { screen: Screen; go: (x: Screen) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(true);
  const [wet, setWet] = useState(true);
  const [back, setBack] = useState(false);
  const [speed, setSpeed] = useState(36);
  const [angle, setAngle] = useState(205);
  const [pump, setPump] = useState(true);

  // while it runs, the pivot creeps round the map (far faster than a real one), only when the phone is on screen
  useEffect(() => {
    if (!on) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    io.observe(root.current!);
    const every = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 2000 : 60;
    const id = window.setInterval(() => {
      if (seen && !document.hidden) setAngle((a) => (a + (back ? -1 : 1) * (speed / 100) * (every / 1000) * 14 + 360) % 360);
    }, every);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, [on, back, speed]);

  const colour = !on ? "#0c0e0c" : wet ? "#3fa9f5" : "#5fd35f";
  const state = !on ? "Stopped" : wet ? "Running with water" : "Running without water";
  const bar = pump ? 3.8 : 0;
  const main = screen === "status" || screen === "alerts";

  return (
    <div ref={root} className="rp-phone" dir="ltr" lang="en">
      <span className="rp-side" style={{ left: "-0.8%", top: "21%", height: "7%" }} />
      <span className="rp-side" style={{ left: "-0.8%", top: "30%", height: "7%" }} />
      <span className="rp-side" style={{ right: "-0.8%", top: "25%", height: "11%" }} />
      <div className="rp-screen">
        <div className="rp-bar" aria-hidden>
          9:41
          <span className="rp-island" />
          <svg viewBox="0 0 48 12" fill="currentColor">
            <path d="M0 8h3v4H0zM5 5.500h3V12H5zM10 3h3v9h-3zM15 0h3v12h-3z" />
            <path d="M24 1h19a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H24a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zm0 1.500a.5.5 0 0 0-.5.5v6a.5.5 0 0 0 .5.5h19a.5.5 0 0 0 .5-.5V3a.5.5 0 0 0-.5-.5zM46 4h1.500v4H46z" />
            <path d="M25 4h14v4H25z" />
          </svg>
        </div>
        <div className="contents" inert={screen === "alerts"}>
          <p className="rp-brand">
            iControl<span>Remote</span>
          </p>
          <div className="rp-tabs">
            <button type="button" aria-pressed={screen !== "pump"} onClick={() => go("status")}>Status</button>
            <button type="button" aria-pressed={screen === "pump"} onClick={() => go("pump")}>iControl Pump</button>
            <button type="button" className="rp-bell" aria-label="Alerts" onClick={() => go("alerts")}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a6 6 0 0 0-6 6v5l-2 3v1h16v-1l-2-3V8a6 6 0 0 0-6-6zM9.500 19a2.500 2.500 0 0 0 5 0z" /></svg>
            </button>
          </div>

          <div className="rp-page">
            {main && (
              <>
                <div className="rp-title">
                  <span>
                    Demo Pivot
                    <br />
                    <small>400 m &nbsp; 360° &nbsp; 50.3 ha</small>
                  </span>
                  <span className="rp-sync">00:05</span>
                </div>
                <div className="rp-map">
                  <Image src="/media/img/remote-pivot-map.webp" alt="" fill sizes="340px" className="object-cover" />
                  <svg viewBox="0 0 320 290" aria-hidden>
                    <circle cx="160" cy="145" r="130" fill={colour} fillOpacity=".16" stroke="#fff" strokeWidth="1.500" />
                    <g transform={`rotate(${angle} 160 145)`}>
                      <path d="M160 145V15" stroke={colour} strokeWidth="5" strokeLinecap="round" />
                      <path d={back ? "M156 40l-20 10 20 10z" : "M164 40l20 10-20 10z"} fill={colour} stroke="#fff" />
                    </g>
                    <circle cx="160" cy="145" r="5" fill="#fff" />
                  </svg>
                  <span className="rp-maptype">Satellite</span>
                  <span className="rp-state">{state}</span>
                </div>
                <p className="rp-rule">Status</p>
                <div className="rp-row">
                  <button type="button" className="rp-btn" aria-pressed={!on} onClick={() => setOn(false)}><Square /> {on ? "Stop" : "OFF"}</button>
                  <button type="button" className="rp-btn" aria-pressed={on} onClick={() => setOn(true)}><Play /> {on ? "ON" : "Start"}</button>
                </div>
                <p className="rp-rule">Direction and water</p>
                <div className="rp-row">
                  <button type="button" className="rp-btn" aria-pressed={back} onClick={() => setBack(true)}>Reverse</button>
                  <button type="button" className="rp-btn" aria-pressed={!back} onClick={() => setBack(false)}>Forward</button>
                  <button type="button" className="rp-btn" aria-pressed={wet} onClick={() => setWet((w) => !w)}>Water</button>
                </div>
                <label className="rp-speed">
                  Speed
                  <input type="range" min={5} max={100} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
                  <b>{speed} %</b>
                </label>
              </>
            )}

            {screen === "readings" && (
              <>
                <p className="rp-heading">Pivot <b>Status</b></p>
                <dl className="rp-list">
                  {(
                    [
                      ["End pressure", on && wet ? "1.4 bar" : "0 bar"],
                      ["Speed set point", `${speed} %`],
                      ["Actual speed", `${on ? speed : 0} %`],
                      ["Angle", `${angle.toFixed(1)}°`],
                      ["Water control", wet ? "Wet" : "Dry"],
                      ["End gun", on && wet ? "ON" : "OFF"],
                      ["Wire cut alarm", "OK", 1],
                      ["Power supply", "OK", 1],
                      ["GPS status", "OK", 1],
                      ["Cellular signal", "Good"],
                      ["Running hours", "665 h"],
                      ["Irrigation hours", "522.3 h"],
                    ] as [string, string, 1?][]
                  ).map(([k, v, ok]) => (
                    <div key={k}>
                      <dt>{k}:</dt>
                      <dd>{ok ? <span className="rp-ok">{v}</span> : v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}

            {screen === "pump" && (
              <>
                <p className="rp-heading" style={{ textAlign: "center" }}>Pump 1</p>
                <svg className="rp-gauge" viewBox="0 0 240 172" aria-hidden>
                  <g fill="none" strokeWidth="19">
                    <path d={arc(0, 1.5)} stroke="#e8a840" />
                    <path d={arc(1.5, 5.4)} stroke="#62c83c" />
                    <path d={arc(5.4, 10)} stroke="#d9473f" />
                    <path d={arc(10, 16)} stroke="#a9adaf" />
                  </g>
                  {[0, 2, 4, 6, 8, 10, 12, 14, 16].map((n) => (
                    <text key={n} x={polar(n, 105)[0]} y={polar(n, 105)[1]}>{n}</text>
                  ))}
                  <g className="rp-needle" style={{ transform: `rotate(${(bar / 16) * 240 - 210}deg)`, transformOrigin: "120px 112px" }}>
                    <path d="M112 107.500 196 112l-84 4.500z" fill="#0c0e0c" />
                  </g>
                  <circle cx="120" cy="112" r="8" fill="#0c0e0c" />
                </svg>
                <p className="rp-big">{bar} bar</p>
                <p className="rp-rule">Pump control</p>
                <div className="rp-row">
                  <button type="button" className="rp-btn" aria-pressed={!pump} onClick={() => setPump(false)}><Square /> {pump ? "Stop" : "OFF"}</button>
                  <button type="button" className="rp-btn" aria-pressed={pump} onClick={() => setPump(true)}><Play /> {pump ? "ON" : "Start"}</button>
                </div>
                <dl className="rp-list">
                  {[
                    ["Set point", "3.8 bar"],
                    ["Flow", pump ? "62 m³/h" : "0 m³/h"],
                    ["Total counter", "20,418 m³"],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}:</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
        </div>

        {screen === "alerts" && (
          <div className="rp-shade">
            <div className="rp-alert">
              <b>Demo Pivot: low pressure</b>
              <p>End pressure is below the minimum you set.</p>
              <div className="rp-row">
                <button type="button" className="rp-btn" onClick={() => go("readings")}>Go to pivot</button>
                <button type="button" className="rp-btn" onClick={() => go("status")}>Close</button>
              </div>
            </div>
          </div>
        )}
        <span className="rp-home" />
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
            ? "يربط iControlRemote محورك بهاتفك أو جهازك اللوحي أو حاسوبك، ويعمل مع اللوحة التي لديك. جرّبه على الهاتف هنا."
            : "iControlRemote links your pivot to your phone, tablet or computer, and works with the panel you already have. Try it on the phone here."}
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
            ? "الشاشات توضيحية ببيانات تجريبية. يحتاج إلى تغطية هاتف محمول عند البرج الأخير. قراءة الضغط تتطلب الحساس الاختياري، وعكس الاتجاه يتطلب خيار العكس الآلي في اللوحة."
            : "Screens are an illustration with sample data. Needs mobile coverage at the last tower. Pressure readings need the optional sensor, and reversing needs the panel's auto-reverse option."}
        </p>
      </div>

      <div className="relative isolate grid place-items-center overflow-hidden px-6 py-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-[84px] lg:pb-6">
        <Image src="/media/img/pivot-circles.webp" alt="" fill sizes="(max-width:1024px) 100vw, 50vw" className="-z-10 object-cover" />
        <div className="w-[min(300px,82vw)] [container-type:inline-size] lg:w-[min(350px,calc((100svh-112px)*0.479))]">
          <Phone screen={screen} go={setScreen} />
        </div>
      </div>
    </section>
  );
}
