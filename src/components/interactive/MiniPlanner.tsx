"use client";

import { useMemo, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { findProduct } from "@/content/catalog";
import { useCart } from "@/components/cart/Cart";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { planFarm } from "./Quiz";

/*
 * Homepage farm planner, in a two-panel card: crop tiles, a land-size slider and goal pills on the left;
 * the live recommendation on the right (size of the setup, a scale bar, the equipment list)
 * with a short form that sends the plan to our team on WhatsApp.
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

  // size of the setup, from the land size
  const tier = ha <= 50 ? { en: "Starter", ar: "أساسي", den: "A compact setup for a small farm.", dar: "تجهيز مدمج لمزرعة صغيرة." }
    : ha <= 400 ? { en: "Working farm", ar: "مزرعة عاملة", den: "A full set of machines for a mid-size farm.", dar: "مجموعة معدات كاملة لمزرعة متوسطة." }
    : { en: "Large scale", ar: "نطاق واسع", den: "Several pivots and machines for a large operation.", dar: "عدة محاور ومعدات لمشروع كبير." };
  const scale = Math.round(8 + (Math.log(ha / 5) / Math.log(300)) * 92);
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

  const field = "w-full min-w-0 rounded-none border border-sand-50/15 bg-sand-50/[0.04] px-5 py-3.5 text-sand-50 outline-none transition placeholder:text-sand-50/45 focus:border-green-300";

  return (
    <div data-no-reveal className="rounded-none border border-sand-50/15 bg-sand-50/[0.04] p-5 text-sand-50 sm:p-8">
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        {/* choices */}
        <div className="space-y-8">
          <div>
            <p className="mb-3 text-sm font-semibold">{ar ? "ماذا تزرع؟" : "What are you growing?"}</p>
            <div className="grid grid-cols-3 gap-2">
              {CROPS.map((c) => {
                const on = crop === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setCrop(c.id)}
                    className={`rounded-none border p-4 text-start text-sm transition ${on ? "border-green-300 bg-green-300/15 text-sand-50" : "border-sand-50/15 text-sand-50/70 hover:border-sand-50/45"}`}
                  >
                    {c[l]}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-2 flex items-baseline justify-between text-sm">
              <span className="text-sand-50/65">{ar ? "مساحة الأرض" : "Land size"}</span>
              <span className="font-semibold text-green-300">
                {ha} {ar ? "هكتار" : "ha"}
              </span>
            </span>
            <input type="range" min={5} max={1500} step={5} value={ha} onChange={(e) => setHa(Number(e.target.value))} className="w-full accent-[#b5d28a]" />
          </label>

          <div>
            <p className="mb-3 text-sm font-semibold">{ar ? "ماذا تحتاج؟" : "What do you need?"}</p>
            <div className="flex flex-wrap gap-2">
              {GOALS.map((g) => {
                const on = goals.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setGoals((x) => (on ? x.filter((y) => y !== g.id) : [...x, g.id]))}
                    className={`flex items-center gap-2 rounded-none border px-4 py-2.5 text-sm transition ${on ? "border-green-300 bg-green-300 text-ink-900" : "border-sand-50/15 text-sand-50/85 hover:border-sand-50/50"}`}
                  >
                    {on && <Check />}
                    {g[l]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* recommendation */}
        <div data-tone="dark" className="flex flex-col gap-4 rounded-none border border-sand-50/10 bg-black/20 p-6 text-sand-50">
          <p className="text-sm text-sand-50/55">{ar ? "المقترح" : "Recommended"}</p>
          <div aria-live="polite">
            <p className="text-5xl font-semibold tracking-tight text-green-300">{tier[l]}</p>
            <p className="mt-2 text-sand-50/70">{ar ? tier.dar : tier.den}</p>
          </div>
          <div>
            <div className="mb-2 flex justify-between text-xs text-sand-50/50">
              <span>{ar ? "حجم التجهيز" : "Setup size"}</span>
              <span>
                {plan.length} {ar ? "بنود" : plan.length === 1 ? "item" : "items"}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-sand-50/10">
              <div className="h-full rounded-full bg-gradient-to-r from-green-300 to-[#e4f0b8] transition-[width] duration-500" style={{ width: `${Math.min(100, scale)}%` }} />
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-sand-50/70">
            {plan.length === 0 ? (
              <li>{ar ? "اختر هدفاً واحداً على الأقل." : "Pick at least one goal."}</li>
            ) : (
              plan.map((x) => (
                <li key={x.slug}>
                  · {findProduct(x.slug)!.name} × {x.qty}
                </li>
              ))
            )}
          </ul>
          <div className="mt-auto border-t border-sand-50/10 pt-4">
            <p className="text-sm font-semibold">{ar ? "احصل على سعر دقيق لهذه الخطة" : "Get an exact price for this plan"}</p>
            <form onSubmit={send} className="mt-5 grid gap-2 sm:grid-cols-2">
              <input required value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder={ar ? "اسمك" : "Your name"} aria-label={ar ? "اسمك" : "Your name"} autoComplete="name" />
              <input required value={contact} onChange={(e) => setContact(e.target.value)} className={field} placeholder={ar ? "الهاتف أو واتساب" : "Phone or WhatsApp"} aria-label={ar ? "الهاتف أو واتساب" : "Phone or WhatsApp"} autoComplete="tel" />
              <button disabled={plan.length === 0} className="rounded-none bg-green-300 px-6 py-3.5 font-semibold text-ink-900 transition hover:scale-[1.02] disabled:opacity-50 sm:col-span-2">
                {ar ? "أرسل لي السعر" : "Get my quote"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
