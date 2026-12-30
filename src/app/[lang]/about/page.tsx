import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { brands } from "@/content/catalog";
import { branches, site } from "@/content/site";
import { ContactButton } from "@/components/contact/ContactButton";
import { IconArrow } from "@/components/ui/Icons";
import { HeroIntro } from "@/components/ui/HeroIntro";
import { FieldTexture } from "@/components/ui/FieldTexture";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).nav.about : "About" };
}

/*
 * About, laid out like a company "about" page in blocks of solid colour:
 * a dark-green hero with the story on the end column and a wide photo, a light-green statement,
 * a sand block with how we work and our partner brands, the branches as a list beside a photo,
 * the values as numbered cards on dark green, a careers block and a closing list with the quote button.
 */
const C = {
  en: {
    hero: "Meet Ghargrow",
    statement: "We started in the field, with Libyan farmers and the problems they face every season: sand, heat, scarce water and machines that are hard to service far from the city.",
    how: "We partner with manufacturers proven over decades, then adapt their machines to Libyan land with the right setup, parts on the shelf and operators trained on site.",
    partners: "Our partners",
    peopleTitle: "Three branches, one team",
    hq: "Headquarters",
    branch: "Branch",
    visit: "Find us",
    linkedin: "Meet the team on LinkedIn",
    valuesLead: "Our values are part of every machine we deliver, from the first visit to years of service after the sale.",
    extraValue: { t: "Close to you", d: "Three branches across Libya, so an engineer and the right part are never far away." },
    buildTitle: "Build with us",
    buildP: "We're looking for engineers, technicians and doers ready to help build the future of farming in Libya.",
    buildCta: "Explore careers",
    closeTitle: ["Based in Benghazi.", "Serving all of Libya."],
    closeList: ["Authorised CLAAS and Western distributor", "Delivery, setup and training on your farm", "Genuine parts in stock", "Engineers in three branches", "Service long after the sale"],
    quote: "Start your quote",
  },
  ar: {
    hero: "تعرّف على غرغار",
    statement: "بدأنا من الحقل، مع المزارعين الليبيين وما يواجهونه كل موسم: الرمال والحرارة وندرة المياه، ومعدات يصعب صيانتها بعيداً عن المدن.",
    how: "نتعاون مع مصنّعين أثبتوا جدارتهم لعقود، ثم نهيّئ معداتهم للأرض الليبية بالإعداد الصحيح وقطع الغيار المتوفرة ومشغّلين مدرَّبين في الموقع.",
    partners: "شركاؤنا",
    peopleTitle: "ثلاثة فروع، فريق واحد",
    hq: "المقر الرئيسي",
    branch: "فرع",
    visit: "زرنا",
    linkedin: "تعرّف على الفريق عبر لينكدإن",
    valuesLead: "قيمنا جزء من كل آلة نسلّمها، من الزيارة الأولى إلى سنوات الخدمة بعد البيع.",
    extraValue: { t: "قريبون منك", d: "ثلاثة فروع في أنحاء ليبيا، فالمهندس وقطعة الغيار المناسبة دائماً قريبان." },
    buildTitle: "ابنِ معنا",
    buildP: "نبحث عن مهندسين وفنيين وأصحاب عزيمة يساعدوننا في بناء مستقبل الزراعة في ليبيا.",
    buildCta: "استكشف الوظائف",
    closeTitle: ["مقرّنا في بنغازي.", "نخدم كل ليبيا."],
    closeList: ["موزع معتمد لـ CLAAS وWestern", "تسليم وتركيب وتدريب في مزرعتك", "قطع غيار أصلية متوفرة", "مهندسون في ثلاثة فروع", "خدمة تستمر طويلاً بعد البيع"],
    quote: "اطلب عرض سعر",
  },
};

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  const values = [...d.values, t.extraValue];

  return (
    <>
      {/* Hero: title, the story on the end column, then a wide photo running off the end edge */}
      <section className="relative isolate overflow-hidden border-b border-ink-900/10 bg-sand-50 text-ink-900">
        <FieldTexture className="-end-[340px] -top-[260px] w-[760px] md:-end-[220px] md:-top-[380px] md:w-[1080px]" />
        <div className="wrap pt-32 md:pt-40">
          <h1 className="display-xl">{t.hero}</h1>
          <HeroIntro label={d.nav.about} text={d.about.story} />
        </div>
        <div className="mt-16 md:ms-[calc(var(--gutter)+16.66%)] md:mt-24">
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image src="/media/img/team-field.webp" alt="The Ghargrow team in a farm field" fill priority sizes="(max-width:768px) 100vw, 85vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Statement on light green */}
      <section className="relative isolate overflow-hidden border-t border-ink-900/10 bg-sand-50">
        <FieldTexture kind="rows" side="start" />
        <div className="wrap section-y grid md:grid-cols-12">
          <p className="h2 text-balance md:col-span-8 md:col-start-5">{t.statement}</p>
        </div>
      </section>

      {/* How we work, with a photo, then the partner brands */}
      <section className="relative isolate overflow-hidden border-t border-ink-900/10 bg-sand-50">
        <FieldTexture className="-start-[360px] bottom-10 w-[600px] md:-start-[440px] md:bottom-10 md:w-[860px]" />
        <div className="wrap section-y">
          <div className="grid items-center gap-12 md:grid-cols-12">
            <p className="h2 text-balance md:col-span-6">{t.how}</p>
            <div className="relative aspect-[4/5] overflow-hidden md:col-span-5 md:col-start-8">
              <Image src="/media/img/pivot-spray.webp" alt="A Western centre pivot irrigating a field" fill sizes="(max-width:768px) 100vw, 40vw" className="object-cover" />
            </div>
          </div>
          <div className="mt-20 border-t border-ink-900/15 pt-8 md:mt-28">
            <h2 className="sr-only">{t.partners}</h2>
            <ul className="grid grid-cols-1 gap-8 sm:grid-cols-3">
              {(["claas", "western", "arcusin"] as const).map((b) => (
                <li key={b}>
                  <Link
                    href={href(`/products/${b === "claas" ? "tractors-machinery" : b === "western" ? "irrigation" : "bale-handling"}`, lang)}
                    className="group flex flex-col gap-3"
                  >
                    <Image src={brands[b].logo!} alt={brands[b].name} width={600} height={120} className={`${b === "arcusin" ? "h-12" : "h-7"} w-auto max-w-[70%] object-contain object-left rtl:object-right`} />
                    <span className="text-[14px] text-ink-700 transition-colors group-hover:text-green-700">{brands[b].role[lang]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Our people: the branches as rows beside a photo */}
      <section className="relative isolate overflow-hidden bg-sand-50">
        <FieldTexture className="-end-[300px] -bottom-[380px] w-[680px] md:-end-[160px] md:-bottom-[520px] md:w-[980px]" />
        <div className="wrap section-y">
          <h2 className="h2 md:ms-[25%]">{t.peopleTitle}</h2>
          <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-12">
            <div className="relative aspect-[3/4] overflow-hidden md:col-span-3">
              <Image src="/media/img/team-duo.webp" alt="" fill sizes="(max-width:768px) 100vw, 25vw" className="object-cover" />
            </div>
            <div className="md:col-span-9">
              <ul className="divide-y divide-ink-900/15 border-y border-ink-900/15">
                {branches.map((b) => (
                  <li key={b.id}>
                    <Link href={href("/contact", lang)} className="group grid grid-cols-[1fr_auto] items-center gap-4 py-5 md:grid-cols-3">
                      <span className="h3">{b.city[lang]}</span>
                      <span className="hidden text-ink-700 md:block">{b.hq ? t.hq : t.branch}</span>
                      <span className="inline-flex items-center justify-end gap-2 text-[14px] font-medium text-ink-900 group-hover:text-green-700">
                        {t.visit}
                        <IconArrow className="size-3.5 rtl:rotate-180" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="group mt-8 inline-flex items-center gap-2 text-[14px] font-medium hover:text-green-700">
                {t.linkedin}
                <IconArrow className="size-3.5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Values: numbered cards on dark green */}
      <section data-tone="dark" className="bg-green-900 text-sand-50">
        <div className="wrap section-y">
          <h2 className="sr-only">{d.about.values}</h2>
          <p className="h2 max-w-[24ch] text-balance text-sand-50!">{t.valuesLead}</p>
          <ol className="mt-16 grid gap-px bg-sand-50/15 md:mt-24 md:grid-cols-2">
            {values.map((v, i) => (
              <li key={v.t} className="flex min-h-[280px] flex-col justify-between gap-10 bg-green-900 p-6 md:min-h-[360px] md:p-10">
                <span className="font-display text-[clamp(40px,4vw,56px)] leading-none font-medium text-green-300">{i + 1}</span>
                <div>
                  <h3 className="h3 text-sand-50!">{v.t}</h3>
                  <p className="mt-3 max-w-[40ch] text-[16px] leading-relaxed text-sand-50/75">{v.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Careers */}
      <section className="relative isolate overflow-hidden border-t border-ink-900/10 bg-sand-50">
        <FieldTexture kind="rows" side="end" />
        <div className="wrap section-y grid items-center gap-12 md:grid-cols-12">
          <div className="relative aspect-[4/5] overflow-hidden md:col-span-5">
            <Image src="/media/img/team-line.webp" alt="" fill sizes="(max-width:768px) 100vw, 40vw" className="object-cover" />
          </div>
          <div className="md:col-span-5 md:col-start-8">
            <h2 className="h2">{t.buildTitle}</h2>
            <p className="lead mt-6 text-ink-700">{t.buildP}</p>
            <Link href={href("/careers", lang)} className="group mt-8 inline-flex h-12 items-center gap-3 bg-ink-900 px-6 text-[15px] font-medium text-white transition-colors hover:bg-green-700">
              {t.buildCta}
              <IconArrow className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Closing: where we are, what you get, the quote button */}
      <section data-tone="dark" className="bg-green-900 text-sand-50">
        <div className="wrap section-y grid gap-12 md:grid-cols-12">
          <h2 className="h2 text-sand-50! md:col-span-7">
            {t.closeTitle[0]}
            <br />
            {t.closeTitle[1]}
          </h2>
          <div className="md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9">
            <ul className="divide-y divide-sand-50/15 border-y border-sand-50/15">
              {t.closeList.map((x) => (
                <li key={x} className="flex items-center gap-3 py-4 text-[16px]">
                  <span aria-hidden className="size-2 shrink-0 bg-green-300" />
                  {x}
                </li>
              ))}
            </ul>
            <ContactButton variant="light" className="mt-8">
              {t.quote}
            </ContactButton>
          </div>
        </div>
      </section>
    </>
  );
}
