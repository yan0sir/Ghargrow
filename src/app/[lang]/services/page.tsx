import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { services } from "@/content/more";
import { branches } from "@/content/site";
import { ContactButton, WhatsAppButton } from "@/components/contact/ContactButton";
import { HeroIntro } from "@/components/ui/HeroIntro";
import { FieldTexture } from "@/components/ui/FieldTexture";
import { IconArrow } from "@/components/ui/Icons";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).services.title : "Services" };
}

/*
 * Services in the About layout: dark-green hero with the intro block and a wide photo, a large statement,
 * one block per service (text beside a photo, sides alternating, each keeps its #id for deep links),
 * the numbered list of what every service covers on dark green, the branches as rows, and a closing block.
 */
const C = {
  en: {
    statement: "A machine is only as good as the support behind it. Our work starts when the delivery truck leaves your farm.",
    coversLead: "Whatever the machine, every service visit comes with the same promise.",
    branchesT: "A team near every farm",
    hq: "Headquarters",
    branch: "Branch",
    visit: "Find us",
    ctaT: "Need a hand in the field?",
    ctaP: "Call your nearest branch or message us on WhatsApp. Tell us the machine and the problem and we'll get someone out to you.",
  },
  ar: {
    statement: "قيمة الآلة بقدر الدعم الذي خلفها. يبدأ عملنا حين تغادر شاحنة التسليم مزرعتك.",
    coversLead: "مهما كانت الآلة، تأتي كل زيارة خدمة بالوعد نفسه.",
    branchesT: "فريق قريب من كل مزرعة",
    hq: "المقر الرئيسي",
    branch: "فرع",
    visit: "زرنا",
    ctaT: "تحتاج مساعدة في الحقل؟",
    ctaP: "اتصل بأقرب فرع أو راسلنا عبر واتساب. أخبرنا بالآلة والمشكلة وسنرسل من يساعدك.",
  },
};

export default async function ServicesPage({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  // the numbered cards: one per service, its first point as the line under the title
  const covers = services.map((s) => ({ t: s.title[lang], d: s.points[0]?.[lang] ?? "" }));

  return (
    <>
      {/* Hero: title, intro block, then a wide photo running off the end edge */}
      <section className="relative isolate overflow-hidden border-b border-ink-900/10 bg-sand-50 text-ink-900">
        <FieldTexture className="-end-[340px] -top-[260px] w-[760px] md:-end-[220px] md:-top-[380px] md:w-[1080px]" />
        <div className="wrap pt-32 md:pt-40">
          <h1 className="display-xl max-w-[16ch] text-balance">{d.services.title}</h1>
          <HeroIntro label={d.nav.services} text={d.services.lead} />
        </div>
        <div className="mt-16 md:ms-[calc(var(--gutter)+16.66%)] md:mt-24">
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image src="/media/img/team-line.webp" alt="Ghargrow engineers in the field" fill priority sizes="(max-width:768px) 100vw, 85vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Statement */}
      <section className="relative isolate overflow-hidden border-t border-ink-900/10 bg-sand-50">
        <FieldTexture kind="rows" side="start" />
        <div className="wrap section-y grid md:grid-cols-12">
          <p className="h2 text-balance md:col-span-8 md:col-start-5">{t.statement}</p>
        </div>
      </section>

      {/* One block per service, photo side alternating */}
      {services.map((s, i) => (
        <section key={s.id} id={s.id} className="relative isolate overflow-hidden scroll-mt-20 border-t border-ink-900/10 bg-sand-50">
        {i % 2 ? <FieldTexture kind="rows" side="end" /> : <FieldTexture className="-start-[400px] -bottom-[360px] w-[700px] md:-start-[460px] md:-bottom-[420px] md:w-[1000px]" />}
          <div className="wrap section-y grid items-center gap-12 md:grid-cols-12">
            <div className={`md:col-span-6 ${i % 2 ? "md:order-2 md:col-start-7" : ""}`}>
              <h2 className="h2">{s.title[lang]}</h2>
              <p className="lead mt-6 max-w-[520px] text-ink-700">{s.body[lang]}</p>
              <ul className="mt-8 max-w-[520px] divide-y divide-ink-900/10 border-y border-ink-900/10">
                {s.points.map((pt, k) => (
                  <li key={k} className="flex items-center gap-4 py-3.5 text-[16px]">
                    <span aria-hidden className="size-2 shrink-0 bg-green-700" />
                    {pt[lang]}
                  </li>
                ))}
              </ul>
              <ContactButton className="mt-8" topic={{ label: s.title[lang], kind: "service" }}>
                {d.cta.inquire}
              </ContactButton>
            </div>
            <div className={`relative aspect-[4/5] overflow-hidden md:col-span-5 ${i % 2 ? "md:order-1 md:col-start-1" : "md:col-start-8"}`}>
              <Image src={s.image} alt="" fill sizes="(max-width:768px) 100vw, 40vw" className="object-cover" />
            </div>
          </div>
        </section>
      ))}

      {/* What every service covers: numbered cards on dark green */}
      <section data-tone="dark" className="bg-green-900 text-sand-50">
        <div className="wrap section-y">
          <p className="h2 max-w-[24ch] text-balance text-sand-50!">{t.coversLead}</p>
          <ol className="mt-16 grid gap-px bg-sand-50/15 md:mt-24 md:grid-cols-3">
            {covers.map((v, i) => (
              <li key={v.t} className="flex min-h-[280px] flex-col justify-between gap-10 bg-green-900 p-6 md:min-h-[340px] md:p-10">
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

      {/* Branches as rows beside a photo */}
      <section className="relative isolate overflow-hidden bg-sand-50">
        <FieldTexture className="-end-[300px] -bottom-[380px] w-[680px] md:-end-[160px] md:-bottom-[520px] md:w-[980px]" />
        <div className="wrap section-y">
          <h2 className="h2 md:ms-[25%]">{t.branchesT}</h2>
          <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-12">
            <div className="relative aspect-[3/4] overflow-hidden md:col-span-3">
              <Image src="/media/img/team-duo.webp" alt="" fill sizes="(max-width:768px) 100vw, 25vw" className="object-cover" />
            </div>
            <ul className="divide-y divide-ink-900/15 self-start border-y border-ink-900/15 md:col-span-9">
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
          </div>
        </div>
      </section>

      {/* Closing */}
      <section data-tone="dark" className="bg-green-900 text-sand-50">
        <div className="wrap section-y grid gap-12 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <h2 className="h2 text-balance text-sand-50!">{t.ctaT}</h2>
            <p className="lead mt-6 max-w-[520px] text-sand-50/85">{t.ctaP}</p>
          </div>
          <div className="flex flex-wrap gap-3 md:col-span-5 md:justify-end">
            <WhatsAppButton />
            <ContactButton variant="light">{d.cta.inquire}</ContactButton>
          </div>
        </div>
      </section>
    </>
  );
}
