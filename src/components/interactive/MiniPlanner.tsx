"use client";

import { useMemo, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { findProduct } from "@/content/catalog";
import { useCart } from "@/components/cart/Cart";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { planFarm } from "./Quiz";

/*
 * Homepage farm planner, kept to one screen: crop, land size and needs on top; the suggested equipment
 * underneath with a one-line form that sends the plan to our team on WhatsApp.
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

const Check = () => (
  <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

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
  };

  const field = "w-full min-w-0 rounded-none border border-ink-900/15 bg-white/60 px-4 py-3 text-ink-900 outline-none transition placeholder:text-ink-900/45 focus:border-green-700";
  const label = "mb-2.5 block text-sm text-ink-900/60";

  return (
    <div data-no-reveal className="border border-ink-900/15 bg-white/40 text-ink-900">
      {/* choices */}
      <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-2 md:gap-8">
        <div>
          <p className={label}>{ar ? "ماذا تزرع؟" : "What are you growing?"}</p>
          <div className="grid grid-cols-3 border border-ink-900/15">
            {CROPS.map((c) => {
              const on = crop === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCrop(c.id)}
                  className={`px-2 py-2.5 text-sm transition focus-visible:outline-2 focus-visible:outline-green-700 ${on ? "bg-green-700 font-semibold text-sand-50" : "text-ink-900/75 hover:bg-ink-900/5"}`}
                >
                  {c[l]}
                </button>
              );
            })}
          </div>
        </div>

        <label className="block">
          <span className={`${label} flex items-baseline justify-between`}>
            <span>{ar ? "مساحة الأرض" : "Land size"}</span>
            <span className="text-base font-semibold text-green-700 tabular-nums">
              {ha} {ar ? "هكتار" : "ha"}
            </span>
          </span>
          <input type="range" min={5} max={1500} step={5} value={ha} onChange={(e) => setHa(Number(e.target.value))} className="mt-3 w-full accent-[#43780e]" />
        </label>

        <div className="md:col-span-2">
          <p className={label}>{ar ? "ماذا تحتاج؟" : "What do you need?"}</p>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => {
              const on = goals.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setGoals((x) => (on ? x.filter((y) => y !== g.id) : [...x, g.id]))}
                  className={`flex items-center gap-1.5 border px-3.5 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-green-700 ${on ? "border-green-700 bg-green-100 text-green-800" : "border-ink-900/15 text-ink-900/70 hover:border-ink-900/45"}`}
                >
                  {on && <Check />}
                  {g[l]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* what we suggest, and a quote for it */}
      <div className="border-t border-ink-900/15 bg-sand-100 p-5 sm:p-7" aria-live="polite">
        <p className={label}>{ar ? "المعدات المقترحة" : "Suggested equipment"}</p>
        {plan.length === 0 ? (
          <p className="text-sm text-ink-900/70">{ar ? "اختر حاجة واحدة على الأقل." : "Pick at least one need."}</p>
        ) : (
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[15px]">
            {plan.map((x) => (
              <li key={x.slug}>
                {findProduct(x.slug)!.name} <span className="text-green-700 tabular-nums">× {x.qty}</span>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={send} className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input required value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder={ar ? "اسمك" : "Your name"} aria-label={ar ? "اسمك" : "Your name"} autoComplete="name" />
          <input required value={contact} onChange={(e) => setContact(e.target.value)} className={field} placeholder={ar ? "الهاتف أو واتساب" : "Phone or WhatsApp"} aria-label={ar ? "الهاتف أو واتساب" : "Phone or WhatsApp"} autoComplete="tel" />
          <button disabled={plan.length === 0} className="col-span-2 bg-green-700 px-6 py-3 font-semibold whitespace-nowrap text-sand-50 transition hover:bg-green-800 sm:col-span-1 disabled:opacity-50">
            {ar ? "أرسل لي السعر" : "Get my quote"}
          </button>
        </form>
      </div>
    </div>
  );
}
