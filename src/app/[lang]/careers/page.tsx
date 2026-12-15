import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { jobs } from "@/content/more";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { IconArrow, IconMail, IconWhatsApp } from "@/components/ui/Icons";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/careers">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).careers.title : "Careers" };
}

/* Careers: dark-green hero with a strip of photos, why join as photo cards, open roles as rows, a closing quote. */
const C = {
  en: {
    hero: "Build the future of farming in Libya",
    heroP: "We bring proven machines to Libyan farms and stay long after the sale. We're a team that works in the field, learns fast and backs one another.",
    see: "See open roles",
    whyTitle: "Why Ghargrow",
    whyP: "We're hiring people ready to help Libyan farms grow more with less water.",
    why: [
      { t: "A growing team with real impact", d: "Your work reaches farms across the country, season after season.", img: "/media/img/team-line.webp" },
      { t: "Three branches across Libya", d: "Benghazi, Sabha and Jalu, close to the farms we serve.", img: "/media/img/pivot-sunrise.webp" },
      { t: "Trained by world brands", d: "Learn CLAAS, Western and Arcusin machines from their own specialists.", img: "/media/img/expo-team.webp" },
    ],
    apply: "Apply",
    quote: "Every machine we deliver is only as good as the people who set it up and keep it running. That's why we invest in our team first.",
    quoteBy: "Ghargrow management",
  },
  ar: {
    hero: "ابنِ مستقبل الزراعة في ليبيا",
    heroP: "نجلب معدات مجرّبة إلى المزارع الليبية ونبقى طويلاً بعد البيع. نحن فريق يعمل في الحقل ويتعلم بسرعة ويساند بعضه.",
    see: "الوظائف المتاحة",
    whyTitle: "لماذا غرغار",
    whyP: "نوظّف أشخاصاً مستعدين لمساعدة المزارع الليبية على إنتاج أكثر بمياه أقل.",
    why: [
      { t: "فريق ينمو وأثر حقيقي", d: "يصل عملك إلى مزارع في أنحاء البلاد موسماً بعد موسم.", img: "/media/img/team-line.webp" },
      { t: "ثلاثة فروع في ليبيا", d: "بنغازي وسبها وجالو، قريباً من المزارع التي نخدمها.", img: "/media/img/pivot-sunrise.webp" },
      { t: "تدريب من علامات عالمية", d: "تعلّم معدات CLAAS وWestern وArcusin من متخصصيها.", img: "/media/img/expo-team.webp" },
    ],
    apply: "قدّم",
    quote: "قيمة كل آلة نسلّمها بقدر الأشخاص الذين يركّبونها ويحافظون على عملها. لذلك نستثمر في فريقنا أولاً.",
    quoteBy: "إدارة غرغار",
  },
};

const STRIP = ["team-field", "expo-team-2", "pivot-wheel", "team-duo", "combine-field"];

export default async function CareersPage({ params }: PageProps<"/[lang]/careers">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  return (
    <>
      {/* Hero */}
      <section data-tone="dark" className="bg-green-900 text-sand-50">
        <div className="wrap pt-32 pb-16 md:pt-40 md:pb-24">
          <h1 className="display-xl max-w-[18ch] text-balance text-sand-50!">{t.hero}</h1>
          <div className="mt-12 grid grid-cols-3 gap-2 md:mt-16 md:grid-cols-5 md:gap-3">
            {STRIP.map((s, i) => (
              <div key={s} className={`relative aspect-[3/4] overflow-hidden ${i > 2 ? "hidden md:block" : ""}`}>
                <Image src={`/media/img/${s}.webp`} alt="" fill priority={i < 3} sizes="(max-width:768px) 33vw, 20vw" className="object-cover" />
              </div>
            ))}
          </div>
          <div className="mt-12 md:ms-[41.66%] md:mt-16 md:max-w-[560px]">
            <p className="lead text-sand-50/85">{t.heroP}</p>
            <a href="#roles" className="mt-6 inline-flex items-center gap-2 text-[15px] font-medium text-green-300 hover:text-sand-50">
              {t.see}
              <IconArrow className="size-4 rotate-90" />
            </a>
          </div>
        </div>
      </section>

      {/* Why join */}
      <section className="bg-sand-50">
        <div className="wrap section-y">
          <div className="grid gap-6 md:grid-cols-12 md:items-end">
            <h2 className="h2 md:col-span-6">{t.whyTitle}</h2>
            <p className="lead text-ink-700 md:col-span-4 md:col-start-9">{t.whyP}</p>
          </div>
          <ul className="mt-12 grid gap-6 md:mt-16 md:grid-cols-3">
            {t.why.map((w) => (
              <li key={w.t}>
                <div className="relative aspect-[4/5] overflow-hidden bg-sand-200">
                  <Image src={w.img} alt="" fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover" />
                </div>
                <h3 className="h3 mt-5">{w.t}</h3>
                <p className="mt-2 max-w-[36ch] text-[16px] leading-relaxed text-ink-700">{w.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Open roles as rows; each opens to its duties and how to apply */}
      <section id="roles" className="scroll-mt-24 border-t border-ink-900/10 bg-sand-50">
        <div className="wrap section-y">
          <h2 className="h2">{d.careers.open}</h2>
          <ul className="mt-12 divide-y divide-ink-900/15 border-y border-ink-900/15 md:mt-16">
            {jobs.map((j) => (
              <li key={j.slug}>
                <details className="group py-5">
                  <summary className="grid cursor-pointer list-none grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3 md:grid-cols-12">
                    <span className="w-fit border border-ink-900/30 px-2.5 py-1 text-[13px] text-ink-700 md:col-span-2">{j.team[lang]}</span>
                    <span className="h3 md:col-span-4">{j.title[lang]}</span>
                    <span className="text-[15px] text-ink-700 md:col-span-2">{j.type[lang]}</span>
                    <span className="text-[15px] text-ink-700 md:col-span-2">{j.place[lang]}</span>
                    <span className="inline-flex items-center gap-2 text-[14px] font-medium group-open:text-green-700 md:col-span-2 md:justify-end">
                      {t.apply}
                      <IconArrow className="size-3.5 transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:rotate-90" />
                    </span>
                  </summary>
                  <div className="mt-8 grid gap-8 pb-4 md:grid-cols-12">
                    <div className="md:col-span-6 md:col-start-3">
                      <p className="lead">{j.summary[lang]}</p>
                      <ul className="mt-6 space-y-2">
                        {j.duties.map((x, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="mt-2.5 size-1.5 shrink-0 bg-green-700" />
                            {x[lang]}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="md:col-span-4">
                      <p className="text-sm text-ink-700">{d.careers.applyHow}</p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <a
                          href={`mailto:${site.email}?subject=${encodeURIComponent(`${d.cta.apply}: ${j.title.en}`)}`}
                          className="inline-flex h-12 items-center gap-3 bg-ink-900 px-6 text-white hover:bg-green-700"
                        >
                          <IconMail /> {d.cta.apply}
                        </a>
                        <a
                          href={waLink(site.defaultWhatsapp, `${d.cta.apply}: ${j.title[lang]}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-12 items-center gap-3 bg-whatsapp px-6 text-ink-900"
                        >
                          <IconWhatsApp /> {d.cta.whatsapp}
                        </a>
                      </div>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <p className="h3">{d.careers.general}</p>
            <a href={`mailto:${site.email}?subject=CV`} className="inline-flex h-12 items-center gap-3 bg-green-700 px-6 text-white hover:bg-green-800">
              <IconMail /> {site.email}
            </a>
          </div>
        </div>
      </section>

      {/* A closing quote beside a photo */}
      <section className="bg-green-100">
        <div className="wrap section-y grid gap-12 md:grid-cols-12 md:items-center">
          <figure className="md:col-span-6">
            <blockquote className="h2 text-balance">“{t.quote}”</blockquote>
            <figcaption className="mt-8 text-[15px] text-ink-700">{t.quoteBy}</figcaption>
          </figure>
          <div className="relative aspect-[4/5] overflow-hidden md:col-span-5 md:col-start-8">
            <Image src="/media/img/expo-team-2.webp" alt="" fill sizes="(max-width:768px) 100vw, 40vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}
