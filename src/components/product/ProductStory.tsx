import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/content/catalog";
import type { Dict } from "@/content/dict";
import { href, type Locale, type L } from "@/lib/i18n";
import { AddToCart } from "@/components/cart/Cart";
import { ContactButton, WhatsAppButton } from "@/components/contact/ContactButton";
import { ProductCard } from "@/components/ui/ProductCard";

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
const OLIVE = "#5b6b34";

/* small line icons for the three figures: power, boost, lift */
const ICONS = [
  <svg key="p" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" /></svg>,
  <svg key="b" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v10M7 12h10" /></svg>,
  <svg key="l" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 5 10h4v5h6v-5h4l-7-7zM5 18h14v3H5z" /></svg>,
];
const val = (v: string | L, lang: Locale) => (typeof v === "string" ? v : v[lang]);

export function ProductStory({ p, lang, d, related }: { p: Product; lang: Locale; d: Dict; related: Product[] }) {
  const ar = lang === "ar";
  const t = {
    request: ar ? "اطلب عرض سعر" : "Request a quote",
    diffTitle: ar ? `ما يميّز ${p.name}` : `The ${p.name} difference`,
    diffSub: ar ? "جرار CLAAS بقوة حصانية عالية وكابينة معلّقة بالكامل، بأرقام CLAAS الرسمية." : "A high-horsepower CLAAS tractor with a fully suspended cab. Official CLAAS figures.",
    howTitle: ar ? "كيف يعمل" : "How it works",
    howSub: ar ? "أربعة أنظمة تعمل معاً، من المحرك إلى الكابينة." : "Four systems working together, from the engine to the cab.",
    builtTitle: ar ? "مصمم لكل أعمال الموسم." : "Built for the whole season.",
    builtSub: ar ? "من الحراثة إلى النقل، جرار واحد لكل المهام." : "From tillage to transport, one tractor for every job.",
    specTitle: ar ? "المواصفات." : "The numbers.",
    closeTitle: ar ? "الموسم لا ينتظر." : "The season doesn't wait.",
    closeSub: ar ? "تحدث مع فريقنا عن AXION المناسب لمزرعتك، وعن التسليم والتدريب والصيانة." : "Talk to our team about the right AXION for your farm, with delivery, training and service included.",
    faq: ar ? "أسئلة شائعة" : "Questions",
  };
  const stats = p.stats ?? [];
  const feats = p.features ?? [];
  // the four cards pinned around the machine in "how it works"
  const how = feats.slice(0, 4).map((f, i) => ({ f, pos: ["md:top-[6%] md:start-0", "md:top-[6%] md:end-0", "md:bottom-[4%] md:start-0", "md:bottom-[4%] md:end-0"][i] }));
  // multi-tone heading: alternate strong and soft words
  const heading = ar ? ["جرار واحد،", "ستة أسباب", "تجعله", "يستحق مكانه"] : ["One tractor,", "six reasons", "it earns", "its keep"];

  return (
    <>
      {/* 1. Hero: full-width field photo, one screen tall */}
      <section data-tone="dark" className="relative isolate h-svh min-h-[640px] overflow-hidden text-sand-50">
        <Image src={p.storyPhotos?.hero ?? p.image} alt={`${p.name} at work in the field`} fill priority sizes="100vw" className="-z-10 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-black/35 to-transparent rtl:bg-gradient-to-l" />
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/45 to-transparent" />
        <div className="wrap flex h-full flex-col justify-end pt-32 pb-14 md:pb-20">
          <div className="max-w-[620px]">
            <nav className="flex flex-wrap gap-2 text-[13px] text-sand-50/75" aria-label="Breadcrumb">
              <Link href={href("/products", lang)} className="hover:text-sand-50">{d.products.title}</Link>/
              <Link href={href(`/products/${p.category}`, lang)} className="hover:text-sand-50">{p.type[lang]}</Link>
            </nav>
            <h1 className="mt-4 border-b border-sand-50/35 pb-6 text-[clamp(44px,5.4vw,80px)] leading-[0.98] font-medium tracking-[-0.035em]">{p.name}</h1>
            <p className="mt-6 text-[clamp(24px,2.2vw,32px)] leading-[1.15] font-medium tracking-[-0.02em]">{ar ? "قوة كاملة في جرار واحد." : "Packed with power."}</p>
            <p className="mt-4 max-w-[480px] text-[16px] leading-[1.55] text-sand-50/90">{p.summary[lang]}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ContactButton topic={{ label: p.name, kind: "quote" }}>{t.request}</ContactButton>
              <WhatsAppButton label={p.name} />
            </div>
            <AddToCart slug={p.slug} className="mt-4 [&_button]:bg-sand-50 [&_button]:text-ink-900 [&_div]:border-sand-50/50" />
          </div>
        </div>
      </section>

      {/* 2. The difference: title + caps line, then three icon / figure / caps-note columns */}
      <section className="bg-[#f6f3ef]">
        <div className="wrap py-16 md:py-24">
          <h2 className="max-w-[12ch] text-[clamp(40px,4.4vw,68px)] leading-[1.02] font-medium tracking-[-0.035em]" style={{ color: OLIVE }}>{t.diffTitle}</h2>
          <p className="mt-6 max-w-[520px] text-[15px] leading-[1.6] tracking-[0.02em] uppercase" style={{ color: OLIVE }}>{t.diffSub}</p>
          <dl className="mt-20 grid gap-12 md:mt-36 md:grid-cols-3 md:gap-10">
            {stats.slice(0, 3).map((s, i) => (
              <div key={s.value} className="max-w-[340px]">
                <span aria-hidden className="block size-7" style={{ color: OLIVE }}>{ICONS[i % ICONS.length]}</span>
                <dt className="mt-6 text-[clamp(26px,2.3vw,34px)] leading-[1.12] font-medium tracking-[-0.02em]" style={{ color: OLIVE }}>
                  {s.value} {s.label[lang]}
                </dt>
                {s.note && <dd className="mt-4 text-[14px] leading-[1.55] tracking-[0.02em] uppercase" style={{ color: OLIVE }}>{s.note[lang]}</dd>}
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Statement split: photo left; big statement top, body copy bottom on the right */}
      {p.statement && p.storyPhotos && (
        <section className="grid bg-[#f6f3ef] md:min-h-svh md:grid-cols-2">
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

      {/* 3. How it works: machine in the middle, four cards around it */}
      <section className="bg-sand-50">
        <div className="wrap py-16 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="text-[clamp(32px,3.6vw,56px)] leading-none font-medium tracking-[-0.03em]" style={{ color: OLIVE }}>{t.howTitle}</h2>
            <p className="max-w-[360px] font-mono text-[11px] leading-[1.6] tracking-[0.12em] text-ink-900/70 uppercase">{t.howSub}</p>
          </div>
          <div className="relative mt-12 grid gap-4 sm:grid-cols-2 md:block md:aspect-[16/8]">
            {p.cutout && (
              <div className="relative order-first mx-auto w-[86%] sm:col-span-2 md:absolute md:inset-x-[22%] md:top-1/2 md:w-auto md:-translate-y-1/2">
                <div aria-hidden className="absolute inset-[8%] rounded-full border border-dashed" style={{ borderColor: `${OLIVE}55` }} />
                <Image src={p.cutout} alt="" width={1600} height={1289} sizes="(max-width:768px) 86vw, 56vw" className="relative h-auto w-full" />
              </div>
            )}
            {how.map(({ f, pos }, i) => (
              <div key={f.key} className={`rounded-[10px] border border-ink-900/10 bg-white/70 p-5 backdrop-blur md:absolute md:w-[23%] ${pos}`}>
                <p className="font-mono text-[11px] tracking-[0.14em] uppercase" style={{ color: OLIVE }}>{String(i + 1).padStart(2, "0")}</p>
                <p className="mt-2 text-[18px] leading-tight font-medium text-ink-900">{f.title[lang]}</p>
                {f.points?.[0] && <p className="mt-2 text-[14px] leading-[1.45] text-ink-900/70">{f.points[0][lang]}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Multi-tone heading beside the features */}
      <section className="bg-sand-50">
        <div className="wrap grid gap-12 border-t border-ink-900/10 py-16 md:grid-cols-12 md:py-24">
          <h2 className="text-[clamp(34px,4vw,60px)] leading-[1.02] font-medium tracking-[-0.03em] md:sticky md:top-28 md:col-span-5 md:self-start">
            {heading.map((w, i) => (
              <span key={i} style={{ color: i % 2 ? `${OLIVE}80` : OLIVE }}>
                {w}{" "}
              </span>
            ))}
          </h2>
          <ol className="md:col-span-6 md:col-start-7">
            {feats.map((f, i) => (
              <li key={f.key} className="grid grid-cols-[88px_1fr] gap-5 border-t border-ink-900/10 py-7 first:border-t-0 first:pt-0 sm:grid-cols-[120px_1fr]">
                <div className="relative aspect-square overflow-hidden rounded-[8px] bg-sand-200">
                  <Image src={f.image} alt="" fill sizes="120px" className="object-cover" />
                </div>
                <div>
                  <p className="font-mono text-[11px] tracking-[0.14em] uppercase" style={{ color: OLIVE }}>{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-1 text-[20px] leading-tight font-medium text-ink-900">{f.title[lang]}</h3>
                  <p className="mt-2 text-[15px] leading-[1.55] text-pretty text-ink-900/75">{f.body[lang]}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Field-proven band: work photos with a figure badge */}
      {p.apps && (
        <section data-tone="dark" className="text-sand-50" style={{ background: OLIVE }}>
          <div className="wrap py-16 md:py-24">
            <div className="mx-auto max-w-[760px] text-center">
              <h2 className="text-[clamp(36px,4.4vw,68px)] leading-[1.02] font-medium tracking-[-0.03em]">{t.builtTitle}</h2>
              <p className="mt-4 font-mono text-[12px] tracking-[0.14em] text-sand-50/80 uppercase">{t.builtSub}</p>
            </div>
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {p.apps.map((a, i) => (
                <li key={a.stat} className={`relative aspect-[3/4] overflow-hidden rounded-[10px] ${i % 2 ? "lg:mt-14" : ""}`}>
                  <Image src={a.image} alt="" fill sizes="(max-width:640px) 90vw, 25vw" className="object-cover" />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                  <p className="absolute start-4 top-4 rounded-[6px] px-3 py-2 text-[22px] leading-none font-medium text-sand-50" style={{ background: OLIVE }}>{a.stat}</p>
                  <div className="absolute inset-x-4 bottom-4">
                    <p className="text-[20px] font-medium">{a.title[lang]}</p>
                    <p className="mt-1 text-[14px] leading-[1.4] text-sand-50/85">{a.body[lang]}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 6. The numbers: photo left, big spec values right */}
      <section className="grid bg-sand-50 md:grid-cols-2">
        <div className="relative aspect-[4/3] md:aspect-auto">
          <Image src={p.storyPhotos?.specs ?? p.image} alt="" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
        </div>
        <div className="px-[var(--gutter)] py-14 md:px-14 md:py-20" style={{ background: "#f6f3ee" }}>
          <h2 className="text-[clamp(34px,3.6vw,56px)] leading-none font-medium tracking-[-0.03em]" style={{ color: OLIVE }}>{t.specTitle}</h2>
          <dl className="mt-10">
            {p.specs.map((s, i) => (
              <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-ink-900/15 py-4">
                <dd className="text-[clamp(20px,1.7vw,26px)] leading-tight tracking-[-0.01em] text-ink-900">{val(s.value, lang)}</dd>
                <dt className="font-mono text-[11px] tracking-[0.12em] text-ink-900/60 uppercase">{s.label[lang]}</dt>
              </div>
            ))}
          </dl>
          {p.specsSource && <p className="mt-6 rounded-[6px] px-4 py-3 text-[13px] text-sand-50" style={{ background: OLIVE }}>{p.specsSource[lang]}</p>}
        </div>
      </section>

      {/* 7. Closing banner */}
      {p.storyPhotos && (
        <section data-tone="dark" className="relative isolate overflow-hidden text-sand-50">
          <Image src={p.storyPhotos.wide} alt="" fill sizes="100vw" className="-z-10 object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
          <div className="wrap flex min-h-[80svh] flex-col justify-end py-16">
            <h2 className="max-w-[14ch] text-[clamp(40px,5vw,80px)] leading-[0.98] font-medium tracking-[-0.035em]">{t.closeTitle}</h2>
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
