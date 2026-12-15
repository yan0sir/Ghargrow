import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { site, branches } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { ContactForm } from "@/components/contact/ContactForm";
import { LibyaMap } from "@/components/interactive/LibyaMap";
import { IconArrow } from "@/components/ui/Icons";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).nav.contact : "Contact" };
}

/*
 * Contact, laid out like a careers page: dark-green hero with a strip of photos, three ways to reach us as
 * photo cards, the branches as a list of rows, then the inquiry form beside a photo and the branch map.
 */
const C = {
  en: {
    heroP: "Ask about a machine, a spare part or your whole farm. Our sales team and engineers reply from Benghazi, Sabha and Jalu.",
    toForm: "Send an inquiry",
    waysTitle: "Ways to reach us",
    waysP: "Pick whatever suits you. Most farmers start on WhatsApp.",
    ways: [
      { t: "Ask on WhatsApp", d: "The fastest answer, with prices, availability and delivery.", img: "/media/img/agronomist.webp", cta: "Open WhatsApp" },
      { t: "Visit a branch", d: "See machines and parts in person and meet our engineers.", img: "/media/img/expo-meeting.webp", cta: "See branches" },
      { t: "Email us", d: "For tenders, documents and anything you'd rather put in writing.", img: "/media/img/signing-1.webp", cta: site.email },
    ],
    branchesTitle: "Our branches",
    hq: "Headquarters",
    branch: "Branch",
    call: "Call",
    whatsapp: "WhatsApp",
    formTitle: "Leave your details",
    formP: "Tell us what you grow and how big your farm is. We'll call you back, usually the same day.",
  },
  ar: {
    heroP: "اسأل عن آلة أو قطعة غيار أو مزرعتك كاملة. يرد فريق المبيعات والمهندسون من بنغازي وسبها وجالو.",
    toForm: "أرسل استفساراً",
    waysTitle: "طرق التواصل معنا",
    waysP: "اختر ما يناسبك. معظم المزارعين يبدؤون عبر واتساب.",
    ways: [
      { t: "اسأل عبر واتساب", d: "أسرع رد، مع الأسعار والتوفر والتوصيل.", img: "/media/img/agronomist.webp", cta: "افتح واتساب" },
      { t: "زر أحد الفروع", d: "شاهد المعدات وقطع الغيار بنفسك والتقِ بمهندسينا.", img: "/media/img/expo-meeting.webp", cta: "الفروع" },
      { t: "راسلنا بالبريد", d: "للمناقصات والمستندات وكل ما تفضّل كتابته.", img: "/media/img/signing-1.webp", cta: site.email },
    ],
    branchesTitle: "فروعنا",
    hq: "المقر الرئيسي",
    branch: "فرع",
    call: "اتصل",
    whatsapp: "واتساب",
    formTitle: "اترك بياناتك",
    formP: "أخبرنا بما تزرعه وبمساحة مزرعتك، وسنتصل بك، غالباً في اليوم نفسه.",
  },
};

const STRIP = ["team-field", "expo-team", "pivot-wheel", "agronomist", "bale-stack"];

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  const wayHref = [waLink(site.defaultWhatsapp, d.contact.waGeneral), "#branches", `mailto:${site.email}`];

  return (
    <>
      {/* Hero: title, a strip of photos, then the intro on the end column */}
      <section data-tone="dark" className="bg-green-900 text-sand-50">
        <div className="wrap pt-32 pb-16 md:pt-40 md:pb-24">
          <h1 className="display-xl max-w-[16ch] text-balance text-sand-50!">{d.contact.title}</h1>
          <div className="mt-12 grid grid-cols-3 gap-2 md:mt-16 md:grid-cols-5 md:gap-3">
            {STRIP.map((s, i) => (
              <div key={s} className={`relative aspect-[3/4] overflow-hidden ${i > 2 ? "hidden md:block" : ""}`}>
                <Image src={`/media/img/${s}.webp`} alt="" fill priority={i < 3} sizes="(max-width:768px) 33vw, 20vw" className="object-cover" />
              </div>
            ))}
          </div>
          <div className="mt-12 md:ms-[41.66%] md:mt-16 md:max-w-[560px]">
            <p className="lead text-sand-50/85">{t.heroP}</p>
            <a href="#form" className="group mt-6 inline-flex items-center gap-2 text-[15px] font-medium text-green-300 hover:text-sand-50">
              {t.toForm}
              <IconArrow className="size-4 rotate-90" />
            </a>
          </div>
        </div>
      </section>

      {/* Ways to reach us: three photo cards */}
      <section className="bg-sand-50">
        <div className="wrap section-y">
          <div className="grid gap-6 md:grid-cols-12 md:items-end">
            <h2 className="h2 md:col-span-6">{t.waysTitle}</h2>
            <p className="lead text-ink-700 md:col-span-4 md:col-start-9">{t.waysP}</p>
          </div>
          <ul className="mt-12 grid gap-6 md:mt-16 md:grid-cols-3">
            {t.ways.map((w, i) => (
              <li key={w.t}>
                <a href={wayHref[i]} {...(i === 0 ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-sand-200">
                    <Image src={w.img} alt="" fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105" />
                  </div>
                  <h3 className="h3 mt-5">{w.t}</h3>
                  <p className="mt-2 max-w-[36ch] text-[16px] leading-relaxed text-ink-700">{w.d}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-[14px] font-medium text-green-700">
                    {w.cta}
                    <IconArrow className="size-3.5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Branches as rows, then the map */}
      <section id="branches" className="scroll-mt-24 border-t border-ink-900/10 bg-sand-50">
        <div className="wrap section-y">
          <h2 className="h2">{t.branchesTitle}</h2>
          <ul className="mt-12 divide-y divide-ink-900/15 border-y border-ink-900/15 md:mt-16">
            {branches.map((b) => (
              <li key={b.id} className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3 py-5 md:grid-cols-12">
                <span className="w-fit border border-ink-900/30 px-2.5 py-1 text-[13px] text-ink-700 md:col-span-2">{b.hq ? t.hq : t.branch}</span>
                <span className="h3 md:col-span-4">{b.city[lang]}</span>
                <span dir="ltr" className="col-span-2 font-mono text-[14px] text-ink-700 md:col-span-3 rtl:text-end">
                  {b.phoneDisplay}
                </span>
                <span className="col-span-2 flex gap-5 md:col-span-3 md:justify-end">
                  <a href={`tel:${b.phone}`} className="inline-flex items-center gap-2 text-[14px] font-medium hover:text-green-700">
                    {t.call}
                    <IconArrow className="size-3.5 rtl:rotate-180" />
                  </a>
                  <a href={waLink(b.whatsapp, d.contact.waGeneral)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[14px] font-medium hover:text-green-700">
                    {t.whatsapp}
                    <IconArrow className="size-3.5 rtl:rotate-180" />
                  </a>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-16 md:mt-24">
            <LibyaMap />
          </div>
        </div>
      </section>

      {/* The form beside a photo */}
      <section id="form" data-tone="dark" className="scroll-mt-16 bg-green-900 text-sand-50">
        <div className="wrap section-y grid gap-12 md:grid-cols-12 md:items-center">
          <div className="md:col-span-6">
            <h2 className="h2 text-sand-50!">{t.formTitle}</h2>
            <p className="lead mt-6 max-w-[480px] text-sand-50/80">{t.formP}</p>
            <div className="mt-10">
              <ContactForm />
            </div>
          </div>
          <div className="relative hidden aspect-[4/5] overflow-hidden md:col-span-5 md:col-start-8 md:block">
            <Image src="/media/img/team-duo.webp" alt="" fill sizes="40vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}
