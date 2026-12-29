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
 * Homepage farm planner: a dark green panel beside the section's title, sized so both fit one screen. The three
 * questions on top, the machines they lead to under them as small pictures with how many are needed, then a one-line
 * form that sends the plan to our team on WhatsApp.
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

  const label = "mb-2 block text-[14px] text-sand-50/80";
  const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-50";
  const field = "w-full min-w-0 rounded-none border-0 border-b border-sand-50/45 bg-transparent py-2 text-[16px] text-sand-50 outline-none transition-colors hover:border-sand-50/80 focus:border-sand-50 focus:shadow-[0_1px_0_0_var(--sand-50)]";
  const choice = (on: boolean) =>
    `min-h-11 border transition-colors duration-200 ${ring} ${on ? "border-sand-50 bg-sand-50 text-green-800" : "border-sand-50/30 text-sand-50 hover:border-sand-50 hover:bg-sand-50/10"}`;

  return (
    <div data-no-reveal className="min-w-0 bg-green-800 text-sand-50">
      {/* the three questions */}
      <div className="grid gap-5 p-5 sm:p-7 lg:py-6 md:grid-cols-2 md:gap-x-8">
        <div role="group" aria-labelledby="mp-crop">
          <p id="mp-crop" className={label}>{ar ? "ماذا تزرع؟" : "What are you growing?"}</p>
          <div className="grid grid-cols-3 gap-2">
            {CROPS.map((c) => (
              <button key={c.id} type="button" aria-pressed={crop === c.id} onClick={() => setCrop(c.id)} className={`px-1 text-[15px] ${choice(crop === c.id)}`}>
                {c[l]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="mp-land" className="flex items-end justify-between gap-4">
            <span className="text-[14px] text-sand-50/80">{ar ? "مساحة الأرض" : "Land size"}</span>
            <span className="text-[30px] leading-[0.8] font-normal tracking-tight tabular-nums">
              {ha.toLocaleString("en")}
              <span className="ms-1.5 text-[16px] tracking-normal">{ar ? "هكتار" : "ha"}</span>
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
            className="land-range mt-1.5"
            style={{ "--fill": `${((ha - MIN) / (MAX - MIN)) * 100}%` } as React.CSSProperties}
          />
        </div>

        <div role="group" aria-labelledby="mp-needs" className="md:col-span-2">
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
                  className={`flex items-center gap-2 px-3 text-[14px] sm:px-3.5 ${choice(on)}`}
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
      <div className="border-t border-sand-50/15 p-5 sm:p-7 lg:py-6">
        <p className={label}>{ar ? "المعدات المقترحة" : "Suggested equipment"}</p>
        <div aria-live="polite" className="md:min-h-[164px]">
          {plan.length === 0 ? (
            <p className="max-w-[420px] text-[20px] leading-[1.2] font-light text-balance">
              {ar ? "اختر حاجة واحدة على الأقل لتظهر المعدات هنا." : "Pick at least one need and your equipment appears here."}
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-3 md:grid-cols-4">
              {plan.map((x) => (
                <li key={x.slug} className="planner-in flex min-w-0 items-center gap-2.5">
                  <div className="relative size-12 shrink-0 overflow-hidden bg-sand-50">
                    <Image src={`/tt/${x.slug}.webp`} alt="" fill sizes="64px" className="scale-[1.3] object-contain mix-blend-multiply" />
                  </div>
                  <div className="min-w-0 text-[13px] leading-[1.25]">
                    <p>{findProduct(x.slug)!.name}</p>
                    <p className="text-sand-50/75 tabular-nums">
                      × {x.qty.toLocaleString("en")} {BAGS.has(x.slug) ? (ar ? "كيس" : x.qty === 1 ? "bag" : "bags") : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <form onSubmit={send} className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-[14px] text-sand-50/80">
            {ar ? "اسمك" : "Your name"}
            <input required value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
          </label>
          <label className="text-[14px] text-sand-50/80">
            {ar ? "الهاتف أو واتساب" : "Phone or WhatsApp"}
            <input required type="tel" value={contact} onChange={(e) => setContact(e.target.value)} className={`${field} ${ar ? "text-right" : ""}`} autoComplete="tel" />
          </label>
          <button
            disabled={plan.length === 0}
            className={`col-span-2 min-h-12 bg-sand-50 px-6 sm:col-span-1 text-[16px] font-medium whitespace-nowrap text-green-800 transition-colors hover:bg-green-700 hover:text-sand-50 disabled:pointer-events-none disabled:opacity-45 ${ring}`}
          >
            {ar ? "أرسل لي السعر" : "Get my quote"}
          </button>
          <p role="status" className="text-[14px] text-sand-50/85 col-span-2 empty:hidden sm:col-span-3">
            {sent ? (ar ? "فتحنا واتساب وفيه خطتك. اضغط إرسال هناك لتصل إلى فريقنا." : "WhatsApp opened with your plan. Press send there and it reaches our team.") : ""}
          </p>
        </form>
      </div>
    </div>
  );
}
