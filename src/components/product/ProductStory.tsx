import Image from "next/image";
import type { Product } from "@/content/catalog";
import type { Dict } from "@/content/dict";
import { type Locale, type L } from "@/lib/i18n";
import { QuoteButton } from "@/components/cart/Cart";
import { ContactButton, WhatsAppButton } from "@/components/contact/ContactButton";
import { ProductCard } from "@/components/ui/ProductCard";
import { MachineExplorer } from "./MachineExplorer";
import { RIG_BY_SLUG } from "./rigKinds";
import { FeatureRail } from "./FeatureRail";
import { RemoteApp } from "./RemoteApp";
import { SpecRecord } from "./SpecRecord";

/*
 * Editorial product page, modelled on Farm Minerals' CropTab page:
 *  1. olive hero: name + promise on the left, the machine large on the right
 *  2. "difference" strip: three big figures with small caps captions, then a photo beside a statement
 *  3. "how it works": the machine in the middle with four spec cards pinned around it
 *  4. multi-tone heading beside the feature list
 *  5. olive "field-proven" band: work photos with a figure badge
 *  6. "drop / dissolve" split: photo left, big spec values right
 *  7. full-bleed closing banner, FAQ, related machines
 */
import { ArcList } from "./ArcList";

const OLIVE = "#5b6b34";
/** first sentence only, for compact cards */
const firstSentence = (t: string) => (t.match(/^.*?[.!?؟](\s|$)/)?.[0] ?? t).trim();

/* small line icons for the three figures: power, boost, lift */
const ICONS = [
  <svg key="p" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" /></svg>,
  <svg key="b" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v10M7 12h10" /></svg>,
  <svg key="l" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 5 10h4v5h6v-5h4l-7-7zM5 18h14v3H5z" /></svg>,
];
const line = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/* named icons for irrigation products (stat.icon) */
const STAT_ICONS = {
  wide: <svg {...line}><path d="M3 6v12M21 6v12M3 12h18M7 8.5 3.5 12 7 15.5M17 8.5l3.5 3.5-3.5 3.5" /></svg>,
  drop: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5c4 5 6.5 8.2 6.5 11.5a6.5 6.5 0 0 1-13 0c0-3.3 2.5-6.5 6.5-11.5z" /></svg>,
  globe: <svg {...line}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18" /></svg>,
  tower: <svg {...line}><path d="M10 4h4M10.5 4 5 20M13.5 4 19 20M8 12h8M6 17h12" /></svg>,
  target: <svg {...line}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>,
  dial: <svg {...line}><circle cx="12" cy="12" r="9" /><path d="M12 12l4-5" /></svg>,
  shield: <svg {...line}><path d="M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6l8-3zM8.5 12l2.5 2.5 4.5-5" /></svg>,
  plus: <svg {...line}><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>,
};
const val = (v: string | L, lang: Locale) => (typeof v === "string" ? v : v[lang]);

export function ProductStory({ p, lang, d, related }: { p: Product; lang: Locale; d: Dict; related: Product[] }) {
  const ar = lang === "ar";
  const t = {
    request: ar ? "اطلب عرض سعر" : "Request a quote",
    diffTitle: ar ? `ما يميّز ${p.name}` : `The ${p.name} difference`,
    diffSub: p.story?.diffSub[lang] ?? (ar ? "جرار CLAAS بقوة حصانية عالية وكابينة معلّقة بالكامل، بأرقام CLAAS الرسمية." : "A high-horsepower CLAAS tractor with a fully suspended cab. Official CLAAS figures."),
    howTitle: ar ? "كيف يعمل" : "How it works",
    howSub: ar ? "أربعة أنظمة تعمل معاً، من المحرك إلى الكابينة." : "Four systems working together, from the engine to the cab.",
    builtTitle: p.story?.builtTitle?.[lang] ?? (ar ? "مصمم لكل أعمال الموسم." : "Built for the whole season."),
    builtSub: p.story?.builtSub[lang] ?? (ar ? "من الحراثة والبذر إلى الكبس والنقل، يغطي جرار واحد كل مراحل الموسم. قوة المحرك الإضافية تظهر حين تشتد الحاجة إليها، والهيدروليك يشغّل أثقل المعدات، والكابينة المعلّقة تبقي السائق مرتاحاً في الأيام الطويلة." : "From tillage and drilling to baling and transport, one tractor covers every stage of the season. Extra engine power comes in when the work gets heavy, the hydraulics run the hungriest implements, and the suspended cab keeps the driver fresh through long days."),
    specTitle: ar ? "المواصفات." : "The numbers.",
    closeTitle: p.story?.closeTitle?.[lang] ?? (ar ? "الموسم لا ينتظر." : "The season doesn't wait."),
    closeSub: p.story?.closeSub[lang] ?? (ar ? "تحدث مع فريقنا عن AXION المناسب لمزرعتك، وعن التسليم والتدريب والصيانة." : "Talk to our team about the right AXION for your farm, with delivery, training and service included."),
    faq: ar ? "أسئلة شائعة" : "Questions",
  };
  const stats = p.stats ?? [];
  const feats = p.features ?? [];
  // multi-tone heading: alternate strong and soft words
  const heading = p.story?.heading[lang] ?? (ar ? ["جرار واحد،", "ستة أسباب", "تجعله", "يستحق مكانه"] : ["One tractor,", "six reasons", "it earns", "its keep"]);
  const rig = RIG_BY_SLUG[p.slug];
  const noun = p.story?.noun ?? { en: "workhorse.", ar: "واحد." };

  return (
    <>
      {/* 1. Hero: full-width field photo, one screen tall */}
      <section data-tone="dark" className="relative isolate h-svh min-h-[640px] overflow-hidden text-sand-50">
        <Image src={p.storyPhotos?.hero ?? p.image} alt={`${p.name} at work in the field`} fill priority sizes="100vw" className="-z-10 object-cover motion-safe:animate-[heroZoom_18s_ease-out_forwards]" />
        <style>{`@keyframes heroZoom { from { transform: scale(1.14) } to { transform: scale(1) } }`}</style>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-black/35 to-transparent rtl:bg-gradient-to-l" />
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/45 to-transparent" />
        <div className="wrap flex h-full flex-col justify-end pt-32 pb-14 md:pb-20">
          <div className="max-w-[620px]">
            <h1 className="display-xl border-b border-sand-50/35 pb-6 text-inherit!">{p.name}</h1>
            <p className="mt-6 text-[clamp(24px,2.2vw,32px)] leading-[1.15] font-medium tracking-[-0.02em]">{p.story?.tagline[lang] ?? (ar ? "قوة كاملة في جرار واحد." : "Packed with power.")}</p>
            <p className="mt-4 max-w-[480px] text-[16px] leading-[1.55] text-sand-50/90">{p.summary[lang]}</p>
            <QuoteButton slug={p.slug} label={t.request} className="mt-8" />
          </div>
        </div>
      </section>

      {/* 2. The difference: title + caps line, then three icon / figure / caps-note columns */}
      <section className="bg-sand-50">
        <div className="wrap py-16 md:py-24">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="max-w-[12ch] text-[clamp(40px,4.4vw,68px)] leading-[1.02] font-medium tracking-[-0.035em]" style={{ color: OLIVE }}>{t.diffTitle}</h2>
              <p className="mt-6 max-w-[520px] text-[17px] leading-[1.55]" style={{ color: OLIVE }}>{t.diffSub}</p>
            </div>
            {/* illustration: top lines up with the title, left edge with the third figure column */}
            <Image src={p.lineart ?? "/images/axion-lineart.webp"} alt={`${p.name} line drawing`} width={1200} height={820} className="h-auto max-h-[440px] w-full self-start object-contain mix-blend-multiply md:-mt-4" />
          </div>
          <dl className={`mt-10 grid gap-12 md:grid-cols-3 md:gap-10 ${p.category === "irrigation" ? "md:mt-14" : "md:-mt-6"}`}>
            {stats.slice(0, 3).map((s, i) => (
              <div key={s.value} className="max-w-[340px]">
                <span aria-hidden className="block size-7" style={{ color: OLIVE }}>{s.icon ? STAT_ICONS[s.icon] : ICONS[i % 3]}</span>
                <dt className="mt-6 text-[clamp(26px,2.3vw,34px)] leading-[1.12] font-medium tracking-[-0.02em]" style={{ color: OLIVE }}>
                  <bdi dir="ltr">{s.value}</bdi> {s.label[lang]}
                </dt>
                {s.note && <dd className="mt-4 text-[16px] leading-[1.55]" style={{ color: OLIVE }}>{s.note[lang]}</dd>}
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Statement split: photo left; big statement top, body copy bottom on the right */}
      {p.statement && p.storyPhotos && (
        <section className="grid bg-sand-50 md:min-h-svh md:grid-cols-2">
          <div className="relative aspect-[4/5] md:aspect-auto">
            <Image src={p.storyPhotos.statement} alt="" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-between gap-16 px-[var(--gutter)] py-14 md:px-14 md:py-16">
            <p className="text-[clamp(30px,3.4vw,52px)] leading-[1.06] font-medium tracking-[-0.03em] text-balance" style={{ color: OLIVE }}>{p.statement[lang]}</p>
            {p.statementBody && (
              <div className="max-w-[620px] space-y-6 text-[17px] leading-[1.55] text-ink-900/85">
                {p.statementBody.map((x) => (
                  <p key={x.en}>{x[lang]}</p>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. Scroll-driven 3D explorer of the machine (its own model, see rigs.ts) */}
      {rig && <MachineExplorer lang={lang} kind={rig} name={p.brand === "claas" ? `CLAAS ${p.name}` : p.name} />}

      {/* the phone app that goes with the panel */}
      {rig === "icontrol" && <RemoteApp lang={lang} color={OLIVE} />}

      {/* 4. Features: pinned; scrolling slides the heading and the photo cards to the left */}
      <FeatureRail
        olive={OLIVE}
        title={heading.join(" ")}
        items={feats.map((f) => ({ key: f.key, title: f.title[lang], body: firstSentence(f.body[lang]), image: f.image }))}
      />

      {/* 5. Work band: four equal photo cards, figure under each photo */}
      {p.apps && (
        <section data-tone="dark" className="text-sand-50" style={{ background: OLIVE }}>
          {/* pinned on scroll: title on the left, the arc list (image + turning titles) to its right */}
          <ArcList
            ariaLabel={t.builtTitle}
            activeColor="#d7e6a0"
            textColor="rgba(246,243,238,.55)"
            aside={
              <>
                <h2 className="max-w-[16ch] text-[clamp(34px,4vw,60px)] leading-[1.02] font-medium tracking-[-0.03em]">{t.builtTitle}</h2>
                <p className="mt-4 max-w-[420px] text-[17px] leading-[1.5] text-sand-50/85">{t.builtSub}</p>
              </>
            }
            items={p.apps.map((a) => ({ key: a.stat + a.image, title: a.title[lang], body: a.body[lang], image: a.image }))}
          />
        </section>
      )}

      {/* 6. The numbers: harvest-record layout (sticky heading + scroll ticks, photo, spec table, notes) */}
      <SpecRecord
        olive={OLIVE}
        rows={p.specs.map((s) => ({ label: s.label[lang], value: val(s.value, lang) }))}
        photo={p.storyPhotos?.specs ?? p.image}
        caption={ar ? `${p.name} · في الحقل` : `${p.name} · At work in the field`}
        heading={ar ? { line1: `${p.specs.length} مواصفة.`, pre: p.story ? p.name : "جرار", em: noun.ar } : { line1: `${p.specs.length} specs.`, pre: "One", em: noun.en }}
        counter={ar ? "مواصفة" : "Spec"}
        cols={ar ? ["المواصفة", "القيمة"] : ["Spec", "Value"]}
        paras={(p.statementBody ?? []).map((x) => x[lang])}
      />

      {/* 7. Closing banner */}
      {p.storyPhotos && (
        <section data-tone="dark" className="relative isolate overflow-hidden text-sand-50">
          <Image src={p.storyPhotos.wide} alt="" fill sizes="100vw" className="-z-10 object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
          <div className="wrap flex min-h-[80svh] flex-col justify-end py-16">
            <h2 className="h2 max-w-[14ch] text-inherit!">{t.closeTitle}</h2>
            <p className="mt-5 max-w-[460px] text-[17px] leading-[1.5] text-sand-50/90">{t.closeSub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ContactButton variant="light" topic={{ label: p.name, kind: "quote" }}>{t.request}</ContactButton>
              <WhatsAppButton label={p.name} />
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {p.faq && (
        <section className="bg-sand-50">
          <div className="wrap grid gap-10 py-16 md:grid-cols-12 md:py-24">
            <h2 className="text-[clamp(34px,3.6vw,56px)] leading-none font-medium tracking-[-0.03em] md:col-span-4" style={{ color: OLIVE }}>{t.faq}</h2>
            <div className="border-b border-ink-900/15 md:col-span-8">
              {p.faq.map((f) => (
                <details key={f.q.en} className="group border-t border-ink-900/15">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-medium text-ink-900 [&::-webkit-details-marker]:hidden">
                    {f.q[lang]}
                    <span aria-hidden className="text-[22px] leading-none transition-transform group-open:rotate-45" style={{ color: OLIVE }}>+</span>
                  </summary>
                  <p className="max-w-[640px] pb-6 text-[16px] leading-[1.6] text-ink-900/75">{f.a[lang]}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="border-t border-ink-900/10 bg-sand-50">
          <div className="wrap py-16 md:py-24">
            <h2 className="text-[clamp(30px,3vw,44px)] leading-none font-medium tracking-[-0.03em]" style={{ color: OLIVE }}>{d.products.related}</h2>
            <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <ProductCard key={r.slug} p={r} lang={lang} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
