import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { site } from "@/content/site";
import { IconMail } from "@/components/ui/Icons";
import { HeroIntro } from "@/components/ui/HeroIntro";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/careers">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).careers.title : "Careers" };
}

/* Careers: dark-green hero with a strip of photos, why join as photo cards, and where to send a CV. */
const C = {
  en: {
    hero: "Build the future of farming in Libya",
    heroP: "We bring proven machines to Libyan farms and stay long after the sale. We're a team that works in the field, learns fast and backs one another.",
    cv: "Send us your CV",
    cvP: "Tell us what you do and which branch is closest to you.",
    whyTitle: "Why Ghargrow",
    whyP: "We look for people ready to help Libyan farms grow more with less water.",
    why: [
      { t: "A growing team with real impact", d: "Your work reaches farms across the country, season after season.", img: "/media/img/team-line.webp" },
      { t: "Three branches across Libya", d: "Benghazi, Sabha and Jalu, close to the farms we serve.", img: "/media/img/pivot-sunrise.webp" },
      { t: "Trained by world brands", d: "Learn CLAAS, Western and Arcusin machines from their own specialists.", img: "/media/img/expo-team.webp" },
    ],
  },
  ar: {
    hero: "ابنِ مستقبل الزراعة في ليبيا",
    heroP: "نجلب معدات مجرّبة إلى المزارع الليبية ونبقى طويلاً بعد البيع. نحن فريق يعمل في الحقل ويتعلم بسرعة ويساند بعضه.",
    cv: "أرسل لنا سيرتك الذاتية",
    cvP: "أخبرنا بما تجيده وبأقرب فرع إليك.",
    whyTitle: "لماذا غرغار",
    whyP: "نبحث عن أشخاص مستعدين لمساعدة المزارع الليبية على إنتاج أكثر بمياه أقل.",
    why: [
      { t: "فريق ينمو وأثر حقيقي", d: "يصل عملك إلى مزارع في أنحاء البلاد موسماً بعد موسم.", img: "/media/img/team-line.webp" },
      { t: "ثلاثة فروع في ليبيا", d: "بنغازي وسبها وجالو، قريباً من المزارع التي نخدمها.", img: "/media/img/pivot-sunrise.webp" },
      { t: "تدريب من علامات عالمية", d: "تعلّم معدات CLAAS وWestern وArcusin من متخصصيها.", img: "/media/img/expo-team.webp" },
    ],
  },
};

const STRIP = ["team-field", "expo-team-2", "pivot-wheel", "team-duo", "combine-field"];

export default async function CareersPage({ params }: PageProps<"/[lang]/careers">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  const mail = `mailto:${site.email}?subject=CV`;
  return (
    <>
      {/* Hero */}
      <section className="border-b border-ink-900/10 bg-sand-50 text-ink-900">
        <div className="wrap pt-32 pb-16 md:pt-40 md:pb-24">
          <h1 className="display-xl max-w-[18ch] text-balance">{t.hero}</h1>
          <div className="mt-12 grid grid-cols-3 gap-2 md:mt-16 md:grid-cols-5 md:gap-3">
            {STRIP.map((s, i) => (
              <div key={s} className={`relative aspect-[3/4] overflow-hidden rounded-card ${i > 2 ? "hidden md:block" : ""}`}>
                <Image src={`/media/img/${s}.webp`} alt="" fill priority={i < 3} sizes="(max-width:768px) 33vw, 20vw" className="object-cover" />
              </div>
            ))}
          </div>
          <HeroIntro label={d.nav.careers} text={t.heroP} link={{ href: mail, label: t.cv }} />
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
                <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-sand-200">
                  <Image src={w.img} alt="" fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover" />
                </div>
                <h3 className="h3 mt-5">{w.t}</h3>
                <p className="mt-2 max-w-[36ch] text-[16px] leading-relaxed text-ink-700">{w.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* where to send a CV */}
      <section className="bg-sand-50">
        <div className="wrap pb-[clamp(64px,7.5vw,96px)]">
          <div className="flex flex-col items-start gap-6 rounded-card bg-sand-200 p-6 md:flex-row md:items-center md:justify-between md:p-10">
            <div>
              <h2 className="h2">{t.cv}</h2>
              <p className="lead mt-3">{t.cvP}</p>
            </div>
            <a href={mail} className="inline-flex h-12 shrink-0 items-center gap-3 bg-green-700 px-6 text-white transition-colors hover:bg-green-800">
              <IconMail /> {site.email}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
