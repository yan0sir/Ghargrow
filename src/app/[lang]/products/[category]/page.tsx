import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { categories, findCategory, productsIn } from "@/content/catalog";
import { services } from "@/content/more";
import { SplitHeading } from "@/components/motion/Reveal";
import { ShrinkHero } from "@/components/scenes/ShrinkHero";
import { CategoryCarousel } from "@/components/product/CategoryCarousel";
import { productHref } from "@/content/catalog";
import { TURNTABLES } from "@/content/turntables";
import { AttachmentSwap } from "@/components/scenes/AttachmentSwap";
import { PivotSimulator } from "@/components/interactive/PivotSimulator";
import { BaleFlow } from "@/components/interactive/BaleFlow";
import { ContactButton, WhatsAppButton } from "@/components/contact/ContactButton";
import { Btn } from "@/components/ui/Btn";
import { href } from "@/lib/i18n";

// category scenes (attachment swap, pivot simulator, bale flow) are off for now, to be reworked
const SCENES = false;

export function generateStaticParams() {
  return locales.flatMap((lang) => categories.map((c) => ({ lang, category: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/products/[category]">): Promise<Metadata> {
  const { lang, category } = await params;
  const c = findCategory(category);
  if (!c || !hasLocale(lang)) return {};
  return { title: c.title[lang], description: c.intro[lang], openGraph: { images: [c.image] } };
}

export default async function CategoryPage({ params }: PageProps<"/[lang]/products/[category]">) {
  const { lang, category } = await params;
  const c = findCategory(category);
  if (!hasLocale(lang) || !c) notFound();
  const d = getDict(lang);
  const list = productsIn(c.slug);

  return (
    <>
      {/* the hero draws in from the sides as the page scrolls; the description follows below it */}
      <ShrinkHero className="relative h-svh min-h-[560px] overflow-hidden bg-ink-900 text-white">
        {c.video ? (
          <video className="absolute inset-0 size-full object-cover" src={c.video} poster={c.image} autoPlay muted loop playsInline />
        ) : (
          <Image src={c.image} alt="" fill priority sizes="100vw" className="object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-ink-900/10 to-ink-900/30" />
        <div data-hero-copy className="wrap absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-8 pb-14">
          <SplitHeading as="h1" immediate className="display-xl mt-4 max-w-5xl text-white!">
            {c.title[lang]}
          </SplitHeading>
          <div className="flex flex-wrap gap-3">
            <WhatsAppButton label={c.title[lang]} />
            <ContactButton variant="light" topic={{ label: c.title[lang], kind: "product" }}>
              {d.cta.inquire}
            </ContactButton>
          </div>
        </div>
      </ShrinkHero>

      {/* the description, centred under the hero, then a rule with a small green square */}
      <section className="pt-24 md:pt-32">
        <div className="wrap text-center">
          <h2 className="text-[clamp(24px,2.4vw,34px)] leading-tight tracking-[-0.02em] text-ink-900">{c.short[lang]}</h2>
          <p className="mx-auto mt-5 max-w-[520px] text-[16px] leading-relaxed text-pretty text-ink-700 md:text-[17px]">{c.intro[lang]}</p>
        </div>
        <div aria-hidden className="relative mt-16 h-px bg-ink-900/15 md:mt-20">
          <span className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 bg-green-700" />
        </div>
      </section>

      <section className="wrap pt-24 pb-10 md:pt-32">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SplitHeading className="h2">{d.products.title}</SplitHeading>
          <p className="font-mono text-sm text-ink-400">
            {list.length} {d.products.count}
          </p>
        </div>
      </section>
      <CategoryCarousel
        rtl={lang === "ar"}
        view={category === "seeds-fertilizers" ? d.cta.viewItem : d.cta.viewProduct}
        items={list.map((p) => ({
          slug: p.slug,
          href: href(productHref(p), lang),
          name: p.name,
          type: p.type[lang],
          summary: p.summary[lang],
          chips: (p.stats?.length ? p.stats.map((s) => s.value) : p.specs.map((s) => (typeof s.value === "string" ? s.value : s.value[lang]))).slice(0, 5),
          video: TURNTABLES.has(p.slug) ? `/tt/${p.slug}.mp4` : undefined,
          poster: TURNTABLES.has(p.slug) ? `/tt/${p.slug}.webp` : (p.card ?? p.image),
        }))}
      />

      {SCENES && c.feature === "attachment-swap" && <AttachmentSwap />}
      {SCENES && c.feature === "pivot-simulator" && (
        <section data-tone="dark" className="section-y bg-green-900 text-white">
          <div className="wrap">
            <SplitHeading className="h2 mt-3 mb-4 max-w-3xl text-white!">{d.home.irrigationTitle}</SplitHeading>
            <p className="lead mb-12 max-w-xl text-white/75">{d.home.irrigationLead}</p>
            <PivotSimulator dark />
          </div>
        </section>
      )}
      {SCENES && c.feature === "bale-flow" && (
        <section className="section-y border-t border-ink-900/10 bg-sand-50">
          <div className="wrap">
            <BaleFlow />
          </div>
        </section>
      )}

      <section className="section-y border-t border-ink-900/10">
        <div className="wrap grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="h2 mt-3">{d.home.servicesTitle}</h2>
            <div className="mt-8">
              <Btn href={href("/services", lang)} variant="outline">
                {d.nav.services}
              </Btn>
            </div>
          </div>
          <ul className="divide-y divide-ink-900/10 border-y border-ink-900/10 md:col-span-7">
            {services.map((s) => (
              <li key={s.id} className="flex gap-6 py-6">
                <span className="font-mono text-sm text-green-700">{s.num}</span>
                <div>
                  <p className="h3">{s.title[lang]}</p>
                  <p className="mt-2 text-ink-700">{s.body[lang]}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
