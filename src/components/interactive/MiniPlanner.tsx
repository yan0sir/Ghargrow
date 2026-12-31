"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSite } from "@/components/providers/SiteProvider";
import { findProduct } from "@/content/catalog";
import { useCart } from "@/components/cart/Cart";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { RIG_BY_SLUG } from "@/components/product/rigKinds";
import { planFarm } from "./Quiz";

const loadStage = () => import("./PlanStage");
const PlanStage = dynamic(loadStage, { ssr: false });

/*
 * Homepage farm planner: a dark green panel beside the section's title, sized so both fit one screen.
 * One question at a time (land size, crop, needs), then the machines they lead to: a 3D model to turn round, the list
 * to switch between them, and a one-line form that sends the plan to our team on WhatsApp.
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

/** a plus turns into a tick, so a choice doesn't rest on colour alone */
const Mark = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden>
    <path d={on ? "M4 12.5l5.5 5.5L20 6.5" : "M12 4v16M4 12h16"} />
  </svg>
);

export function MiniPlanner() {
  const { lang } = useSite();
  const l = lang as "en" | "ar";
  const ar = l === "ar";
  const { add } = useCart();
  const [goals, setGoals] = useState<string[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [ha, setHa] = useState(100);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const plan = useMemo(() => planFarm({ goals, crop: crops.includes("alfalfa") ? "alfalfa" : crops[0], share: 1 / Math.max(1, crops.length), ha, water: "none" }), [goals, crops, ha]);

  const cropName = new Intl.ListFormat(l).format(CROPS.filter((c) => crops.includes(c.id)).map((c) => c[l]));
  const shown = plan.find((x) => x.slug === picked) ?? plan[0];
  const STEPS = ar ? ["المساحة", "المحصول", "الاحتياجات", "معداتك"] : ["Land size", "Crop", "Needs", "Your equipment"];
  /** the furthest step the answers so far allow */
  const open = !crops.length ? 1 : !goals.length ? 2 : 3;

  const go = (n: number) => {
    moved.current = true;
    setSent(false);
    setStep(n);
  };
  // a new step: tell screen readers what it asks, and on phones bring its top back into view
  useEffect(() => {
    if (step === 2) void loadStage(); // the 3D code is fetched while the needs are being picked
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    const top = panel.current!.getBoundingClientRect().top;
    if (top < 0) window.scrollBy({ top: top - 84, behavior: "smooth" });
  }, [step]);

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

  /** the suggested equipment is shown on sand, so the machines stand out; the questions stay on green */
  const light = step === 3;
  const ring = `focus-visible:outline-2 focus-visible:outline-offset-2 ${light ? "focus-visible:outline-green-700!" : "focus-visible:outline-sand-50"}`;
  const field = "w-full min-w-0 rounded-none border-0 border-b border-ink-900/45 bg-transparent py-1.5 text-[16px] text-ink-900 outline-none transition-colors hover:border-ink-900/80 focus:border-green-700 focus:shadow-[0_1px_0_0_var(--green-700)]";
  const choice = (on: boolean) =>
    `border transition-colors duration-200 ${ring} ${on ? "border-sand-50 bg-sand-50 text-green-800" : "border-sand-50/30 text-sand-50 hover:border-sand-50 hover:bg-sand-50/10"}`;
  const main = `min-h-12 bg-sand-50 px-6 text-[16px] font-medium whitespace-nowrap text-green-800 transition-colors hover:bg-green-700 hover:text-sand-50 disabled:pointer-events-none disabled:opacity-45 ${ring}`;
  const submit = `min-h-12 bg-green-700 px-6 text-[16px] font-medium whitespace-nowrap text-sand-50 transition-colors hover:bg-green-800 ${ring}`;
  const question = "text-[30px] leading-[1.1] font-normal tracking-tight text-balance outline-none md:text-[40px]";
  const qty = (x: { slug: string; qty: number }) => `× ${x.qty.toLocaleString("en")}${BAGS.has(x.slug) ? (ar ? " كيس" : x.qty === 1 ? " bag" : " bags") : ""}`;

  return (
    <div ref={panel} data-no-reveal className={`flex min-h-[480px] min-w-0 flex-col transition-colors duration-300 ${light ? "bg-sand-50 text-ink-900" : "bg-green-800 text-sand-50"} lg:h-[min(600px,calc(100svh-130px))] lg:min-h-[540px]`}>
      {/* where you are; steps already answered can be reopened */}
      <ol className="grid grid-cols-4 gap-1.5 px-5 pt-5 sm:px-7 sm:pt-6">
        {STEPS.map((name, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={i > open}
              aria-current={i === step ? "step" : undefined}
              onClick={() => go(i)}
              className={`w-full border-t-2 pt-2 pb-1 text-start text-[12px] leading-tight transition-colors sm:text-[14px] ${ring} ${light ? "border-green-700" : i <= step ? "border-sand-50" : "border-sand-50/25"} ${light ? (i === step ? "text-ink-900" : "text-ink-900/70 enabled:hover:text-ink-900") : i === step ? "text-sand-50" : "text-sand-50/70 enabled:hover:text-sand-50"}`}
            >
              {name}
            </button>
          </li>
        ))}
      </ol>

      {step < 3 ? (
        <div key={step} className="planner-in flex flex-1 flex-col px-5 pt-8 pb-5 sm:px-7 sm:pb-7">
          {step === 0 && (
            <>
              <h3 ref={heading} tabIndex={-1} className={question}>{ar ? "كم مساحة أرضك؟" : "How big is your land?"}</h3>
              <div className="my-auto py-8">
                <p className="text-[84px] leading-none font-normal tracking-tight tabular-nums md:text-[132px]" aria-hidden>
                  {ha.toLocaleString("en")}
                  <span className="ms-3 text-[24px] tracking-normal md:text-[32px]">{ar ? "هكتار" : "ha"}</span>
                </p>
                <input
                  type="range"
                  min={MIN}
                  max={MAX}
                  step={5}
                  value={ha}
                  onChange={(e) => setHa(Number(e.target.value))}
                  aria-label={ar ? "مساحة الأرض" : "Land size"}
                  aria-valuetext={`${ha} ${ar ? "هكتار" : "hectares"}`}
                  className="land-range mt-5"
                  style={{ "--fill": `${((ha - MIN) / (MAX - MIN)) * 100}%` } as React.CSSProperties}
                />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h3 ref={heading} tabIndex={-1} className={question}>{ar ? "ماذا تزرع؟" : "What are you growing?"}</h3>
              <p className="mt-2 text-[16px] text-sand-50/80">{ar ? "اختر واحداً أو أكثر." : "Pick one or more."}</p>
              <div className="my-auto grid gap-2 py-6 sm:grid-cols-3 sm:gap-3">
                {CROPS.map((c) => {
                  const on = crops.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setCrops((x) => (on ? x.filter((y) => y !== c.id) : [...x, c.id]))}
                      className={`flex min-h-16 items-center justify-between gap-3 px-5 py-4 text-start text-[22px] sm:min-h-40 md:text-[26px] ${choice(on)}`}
                    >
                      {c[l]}
                      <Mark on={on} />
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3 ref={heading} tabIndex={-1} className={question}>{ar ? "ماذا تحتاج؟" : "What do you need?"}</h3>
              <p className="mt-2 text-[16px] text-sand-50/80">{ar ? "اختر واحدة أو أكثر." : "Pick one or more."}</p>
              <div className="my-auto grid gap-2 py-6 sm:grid-cols-2 sm:gap-3">
                {GOALS.map((g) => {
                  const on = goals.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setGoals((x) => (on ? x.filter((y) => y !== g.id) : [...x, g.id]))}
                      className={`flex min-h-14 items-center justify-between gap-3 px-5 text-start text-[18px] md:text-[20px] ${choice(on)}`}
                    >
                      {g[l]}
                      <Mark on={on} />
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex items-center justify-between gap-4">
            {step > 0 ? (
              <button type="button" onClick={() => go(step - 1)} className={`min-h-12 pe-4 text-[16px] text-sand-50/85 underline-offset-4 hover:text-sand-50 hover:underline ${ring}`}>
                {ar ? "رجوع" : "Back"}
              </button>
            ) : (
              <span />
            )}
            <button type="button" disabled={step + 1 > open} onClick={() => go(step + 1)} className={main}>
              {step === 2 ? (ar ? "اعرض معداتي" : "See my equipment") : ar ? "التالي" : "Next"}
            </button>
          </div>
        </div>
      ) : (
        <div className="planner-in flex min-h-0 flex-1 flex-col px-5 pt-5 pb-5 sm:px-7 sm:pb-6">
          <h3 ref={heading} tabIndex={-1} className="text-[17px] text-ink-900/80 outline-none">
            {ar ? `معداتك المقترحة: ${cropName}، ${ha.toLocaleString("en")} هكتار` : `Suggested for ${ha.toLocaleString("en")} ha of ${cropName.toLowerCase()}`}
          </h3>
          <div className="mt-3 grid min-h-0 flex-1 gap-4 md:grid-cols-[minmax(0,1fr)_260px] md:gap-6">
            <div className="h-[240px] min-w-0 md:h-auto md:min-h-[260px]">
              {shown && (
                <PlanStage
                  kind={RIG_BY_SLUG[shown.slug]}
                  name={findProduct(shown.slug)!.name}
                  hint={ar ? "اسحب لتدويره" : "Drag to turn it"}
                  loading={ar ? "جارٍ تحميل النموذج" : "Loading the model"}
                />
              )}
            </div>
            <ul className="grid grid-cols-2 content-start gap-x-3 self-start md:grid-cols-1">
              {plan.map((x) => {
                const on = x.slug === shown?.slug;
                return (
                  <li key={x.slug}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPicked(x.slug)}
                      className={`flex min-h-11 w-full flex-col justify-center gap-x-3 px-2.5 py-1.5 text-start md:py-0 text-[14px] leading-tight transition-colors md:min-h-[31px] md:flex-row md:items-center md:justify-between ${ring} ${on ? "bg-green-700 text-sand-50" : "hover:bg-ink-900/5"}`}
                    >
                      <span>{findProduct(x.slug)!.name}</span>
                      <span className={`whitespace-nowrap tabular-nums ${on ? "" : "text-ink-900/70"}`}>{qty(x)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <form onSubmit={send} className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-ink-900/15 pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="text-[14px] text-ink-900/75">
              {ar ? "اسمك" : "Your name"}
              <input required value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
            </label>
            <label className="text-[14px] text-ink-900/75">
              {ar ? "الهاتف أو واتساب" : "Phone or WhatsApp"}
              <input required type="tel" value={contact} onChange={(e) => setContact(e.target.value)} className={`${field} ${ar ? "text-right" : ""}`} autoComplete="tel" />
            </label>
            <button className={`col-span-2 sm:col-span-1 ${submit}`}>{ar ? "أرسل لي السعر" : "Get my quote"}</button>
            <p role="status" className="col-span-2 text-[14px] text-ink-900/80 empty:hidden sm:col-span-3">
              {sent ? (ar ? "فتحنا واتساب وفيه خطتك. اضغط إرسال هناك لتصل إلى فريقنا." : "WhatsApp opened with your plan. Press send there and it reaches our team.") : ""}
            </p>
          </form>
        </div>
      )}
    </div>
  );
}
