import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { ContactForm } from "@/components/contact/ContactForm";
import { LibyaMap } from "@/components/interactive/LibyaMap";
import { IconArrow, IconMail, IconWhatsApp } from "@/components/ui/Icons";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).nav.contact : "Contact" };
}

/*
 * Contact: one large card holds the title over a photo and the inquiry form; then WhatsApp, the farm planner and
 * email as three cards of different weight, and the branches on the map.
 */
const C = {
  en: {
    heroP: "Our sales team and engineers reply from Benghazi, Sabha and Jalu, usually the same day.",
    formTitle: "Tell us what you need",
    topic: "What is it about?",
    waysTitle: "Other ways to reach us",
    wa: ["Ask on WhatsApp", "The fastest answer, with prices, availability and delivery.", "Open WhatsApp"],
    plan: ["Not sure what your land needs?", "Plan your farm"],
    mail: ["Email us", "For tenders, documents and anything you'd rather put in writing."],
    branchesTitle: "Our branches",
  },
  ar: {
    heroP: "يرد فريق المبيعات والمهندسون من بنغازي وسبها وجالو، غالباً في اليوم نفسه.",
    formTitle: "أخبرنا بما تحتاجه",
    topic: "ما موضوع رسالتك؟",
    waysTitle: "طرق أخرى للتواصل",
    wa: ["اسأل عبر واتساب", "أسرع رد، مع الأسعار والتوفر والتوصيل.", "افتح واتساب"],
    plan: ["لست متأكداً مما تحتاجه أرضك؟", "خطّط لمزرعتك"],
    mail: ["راسلنا بالبريد", "للمناقصات والمستندات وكل ما تفضّل كتابته."],
    branchesTitle: "فروعنا",
  },
};

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  const arrow = <IconArrow className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />;

  return (
    <>
      <section id="form" className="bg-sand-50 pt-16 lg:pt-[72px]">
        <div className="wrap py-[var(--gutter)]">
          <ContactForm title={d.nav.contact} intro={t.heroP} formTitle={t.formTitle} topicLabel={t.topic} />
        </div>
      </section>

      {/* WhatsApp leads, the planner and email follow */}
      <section className="bg-sand-50">
        <div className="wrap section-y">
          <h2 className="h2">{t.waysTitle}</h2>
          <div className="mt-10 grid gap-4 md:mt-12 md:grid-cols-2 lg:min-h-[380px] lg:grid-cols-12">
            <a
              href={waLink(site.defaultWhatsapp, d.contact.waGeneral)}
              target="_blank"
              rel="noopener noreferrer"
              data-tone="dark"
              className="group flex min-h-[260px] flex-col justify-between gap-10 rounded-card bg-green-700 p-6 text-sand-50 transition-colors hover:bg-green-800 md:col-span-2 md:p-8 lg:col-span-5"
            >
              <IconWhatsApp className="size-12" />
              <span>
                <span className="block font-display text-[clamp(30px,3.2vw,46px)] leading-[1.05] tracking-[-0.03em] rtl:tracking-normal">{t.wa[0]}</span>
                <span className="mt-3 block max-w-[36ch] text-[17px] leading-normal">{t.wa[1]}</span>
                <span className="mt-6 inline-flex h-12 items-center gap-3 rounded-control bg-sand-50 px-5 text-[16px] font-medium text-green-800">
                  {t.wa[2]}
                  {arrow}
                </span>
              </span>
            </a>
            <Link href={href("/find-your-machine", lang)} data-tone="dark" className="group relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden rounded-card p-6 text-white md:p-8 lg:col-span-4">
              <Image src="/media/img/liner-aerial.webp" alt="" fill sizes="(max-width:768px) 100vw, 33vw" className="-z-20 object-cover object-[60%_50%] transition duration-700 group-hover:scale-105" />
              <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-ink-900/85 via-ink-900/30 to-transparent" />
              <span className="font-display text-[clamp(24px,2.1vw,30px)] leading-[1.15]">{t.plan[0]}</span>
              <span className="mt-4 inline-flex items-center gap-3 text-[16px] font-medium">
                {t.plan[1]}
                {arrow}
              </span>
            </Link>
            <div className="flex min-h-[260px] flex-col justify-between gap-10 rounded-card bg-sand-200 p-6 text-ink-900 md:p-8 lg:col-span-3">
              <IconMail className="size-9 text-green-700" />
              <div>
                <h3 className="font-display text-[clamp(24px,2.1vw,30px)] leading-[1.15]">{t.mail[0]}</h3>
                <p className="mt-3 text-[16px] leading-normal text-ink-700">{t.mail[1]}</p>
                <a href={`mailto:${site.email}`} className="mt-4 inline-block py-1 text-[17px] font-medium break-all text-green-700 underline underline-offset-4 hover:text-green-900">
                  {site.email}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Branches on the map */}
      <section id="branches" className="scroll-mt-24 border-t border-ink-900/10 bg-sand-50">
        <div className="wrap section-y">
          <h2 className="h2">{t.branchesTitle}</h2>
          <div className="mt-12 md:mt-16">
            <LibyaMap />
          </div>
        </div>
      </section>
    </>
  );
}
