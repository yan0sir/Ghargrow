"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useSite } from "@/components/providers/SiteProvider";
import { findProduct } from "@/content/catalog";
import { useCart } from "@/components/cart/Cart";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { planFarm } from "./Quiz";

/*
 * Homepage farm planner: one dark green panel. The three questions stand on one side; on the other the machines
 * they lead to appear as pictures with how many are needed, above a short form that sends the plan to our team on WhatsApp.
 */
const GOALS = [
  { id: "irrigate", en: "Irrigate", ar: "الري" },
  { id: "till", en: "Till & sow", ar: "الحراثة" },
  { id: "forage", en: "Forage", ar: "الأعلاف" },
  { id: "grain", en: "Grain", ar: "الحبوب" },
  { id: "inputs", en: "Seed & fertilizer", ar: "بذور وأسمدة" },
];
const CROPS = [
  { id: "alfalfa", en: "Alfalfa", ar: "برسيم" },
  { id: "wheat", en: "Wheat", ar: "قمح" },
  { id: "veg", en: "Vegetables", ar: "خضروات" },
];

/** counted in 25 kg bags rather than machines */
const BAGS = new Set(["alfalfa-seeds", "sulphur-bentonite-90"]);
const MIN = 5;
const MAX = 1500;

export function MiniPlanner() {
  const { lang } = useSite();
  const l = lang as "en" | "ar";
  const ar = l === "ar";
  const { add } = useCart();
  const [goals, setGoals] = useState<string[]>(["irrigate", "forage"]);
  const [crop, setCrop] = useState("alfalfa");
  const [ha, setHa] = useState(100);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);
  const plan = useMemo(() => planFarm({ goals, crop, ha, water: "none" }), [goals, crop, ha]);

  const cropName = CROPS.find((c) => c.id === crop)![l];

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    plan.forEach((x) => add(x.slug, x.qty, `${ha} ${ar ? "هكتار" : "hectares"}`));
    const lines = plan.map((x) => `• ${findProduct(x.slug)!.name} × ${x.qty}`).join("\n");
    const msg = ar
      ? `مرحباً، أنا ${name} (${contact}). أريد سعراً لهذه الخطة: ${cropName}، ${ha} هكتار\n${lines}`
      : `Hello, I'm ${name} (${contact}). I'd like a price for this plan: ${cropName}, ${ha} ha\n${lines}`;
    window.open(waLink(site.defaultWhatsapp, msg), "_blank", "noopener");
    setSent(true);
  };

  const label = "mb-3 block text-[15px] text-sand-50/80";
  const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-50";
  const field = "mt-1 w-full min-w-0 rounded-none border-0 border-b border-sand-50/45 bg-transparent py-2.5 text-[17px] text-sand-50 outline-none transition-colors hover:border-sand-50/80 focus:border-sand-50 focus:shadow-[0_1px_0_0_var(--sand-50)]";
  const choice = (on: boolean) =>
    `min-h-12 border transition-colors duration-200 ${ring} ${on ? "border-sand-50 bg-sand-50 text-green-800" : "border-sand-50/30 text-sand-50 hover:border-sand-50 hover:bg-sand-50/10"}`;

  return (
    <div data-no-reveal className="mt-10 grid bg-green-800 text-sand-50 md:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* the three questions */}
      <div className="flex flex-col gap-8 p-5 sm:p-8 lg:justify-between lg:p-10">
        <div role="group" aria-labelledby="mp-crop">
          <p id="mp-crop" className={label}>{ar ? "ماذا تزرع؟" : "What are you growing?"}</p>
          <div className="grid grid-cols-3 gap-2">
            {CROPS.map((c) => (
              <button key={c.id} type="button" aria-pressed={crop === c.id} onClick={() => setCrop(c.id)} className={`px-1 text-[15px] sm:text-[17px] ${choice(crop === c.id)}`}>
                {c[l]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="mp-land" className="flex items-end justify-between gap-4">
            <span className="text-[15px] text-sand-50/80">{ar ? "مساحة الأرض" : "Land size"}</span>
            <span className="text-[52px] leading-[0.85] font-normal tracking-tight tabular-nums md:text-[64px]">
              {ha.toLocaleString("en")}
              <span className="ms-2 text-[20px] tracking-normal">{ar ? "هكتار" : "ha"}</span>
            </span>
          </label>
          <input
            id="mp-land"
            type="range"
            min={MIN}
            max={MAX}
            step={5}
            value={ha}
            onChange={(e) => setHa(Number(e.target.value))}
            aria-valuetext={`${ha} ${ar ? "هكتار" : "hectares"}`}
            className="land-range mt-3"
            style={{ "--fill": `${((ha - MIN) / (MAX - MIN)) * 100}%` } as React.CSSProperties}
          />
        </div>

        <div role="group" aria-labelledby="mp-needs">
          <p id="mp-needs" className={label}>{ar ? "ماذا تحتاج؟" : "What do you need?"}</p>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => {
              const on = goals.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setGoals((x) => (on ? x.filter((y) => y !== g.id) : [...x, g.id]))}
                  className={`flex items-center gap-2.5 px-4 text-[15px] ${choice(on)}`}
                >
                  {/* a plus turns into a tick, so the choice doesn't rest on colour alone */}
                  <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                    <path d={on ? "M4 12.5l5.5 5.5L20 6.5" : "M12 4v16M4 12h16"} />
                  </svg>
                  {g[l]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* the machines they lead to, and a price for them */}
      <div className="flex flex-col border-t border-sand-50/15 p-5 sm:p-8 lg:border-s lg:border-t-0 lg:p-10">
        <p className={label}>{ar ? "المعدات المقترحة" : "Suggested equipment"}</p>
        <div aria-live="polite" className="lg:min-h-[360px]">
          {plan.length === 0 ? (
            <p className="max-w-[420px] text-[24px] leading-[1.2] font-light text-balance">
              {ar ? "اختر حاجة واحدة على الأقل لتظهر المعدات هنا." : "Pick at least one need and your equipment appears here."}
            </p>
          ) : (
            <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 sm:gap-x-3">
              {plan.map((x) => (
                <li key={x.slug} className="planner-in min-w-0">
                  <div className="relative aspect-[5/4] overflow-hidden bg-sand-50">
                    <Image src={`/tt/${x.slug}.webp`} alt="" fill sizes="190px" className="scale-[1.3] object-contain mix-blend-multiply" />
                  </div>
                  <p className="mt-2 text-[13px] leading-[1.25] text-pretty">{findProduct(x.slug)!.name}</p>
                  <p className="mt-0.5 text-[13px] text-sand-50/75 tabular-nums">
                    × {x.qty.toLocaleString("en")} {BAGS.has(x.slug) ? (ar ? "كيس" : x.qty === 1 ? "bag" : "bags") : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <form onSubmit={send} className="mt-8 grid gap-x-5 gap-y-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end lg:mt-auto lg:pt-8">
          <label className="text-[15px] text-sand-50/80">
            {ar ? "اسمك" : "Your name"}
            <input required value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
          </label>
          <label className="text-[15px] text-sand-50/80">
            {ar ? "الهاتف أو واتساب" : "Phone or WhatsApp"}
            <input required type="tel" value={contact} onChange={(e) => setContact(e.target.value)} className={`${field} ${ar ? "text-right" : ""}`} autoComplete="tel" />
          </label>
          <button
            disabled={plan.length === 0}
            className={`min-h-13 bg-sand-50 px-7 text-[16px] font-medium whitespace-nowrap text-green-800 transition-colors hover:bg-green-700 hover:text-sand-50 disabled:pointer-events-none disabled:opacity-45 ${ring}`}
          >
            {ar ? "أرسل لي السعر" : "Get my quote"}
          </button>
          <p role="status" className="text-[14px] text-sand-50/85 empty:hidden sm:col-span-3">
            {sent ? (ar ? "فتحنا واتساب وفيه خطتك. اضغط إرسال هناك لتصل إلى فريقنا." : "WhatsApp opened with your plan. Press send there and it reaches our team.") : ""}
          </p>
        </form>
      </div>
    </div>
  );
}
