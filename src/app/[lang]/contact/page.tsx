import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { branches, site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { ContactForm } from "@/components/contact/ContactForm";
import { LibyaMap } from "@/components/interactive/LibyaMap";
import { IconMail, IconPhone, IconWhatsApp } from "@/components/ui/Icons";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).nav.contact : "Contact" };
}

/*
 * Contact: one screen in two halves. The title and the ways to reach us stand on plain sand; beside them the
 * inquiry form floats over the drone film. The branches follow on the map.
 */
const C = {
  en: {
    heroP: "Our sales team and engineers reply from Benghazi, Sabha and Jalu, usually the same day.",
    formTitle: "Tell us what you need",
    topic: "What is it about?",
    call: "Call Benghazi",
    branchesTitle: "Our branches",
  },
  ar: {
    heroP: "يرد فريق المبيعات والمهندسون من بنغازي وسبها وجالو، غالباً في اليوم نفسه.",
    formTitle: "أخبرنا بما تحتاجه",
    topic: "ما موضوع رسالتك؟",
    call: "اتصل ببنغازي",
    branchesTitle: "فروعنا",
  },
};

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  const ways = [
    { icon: <IconWhatsApp className="size-6" />, label: lang === "ar" ? "واتساب" : "WhatsApp", value: branches[0].phoneDisplay, href: waLink(site.defaultWhatsapp, d.contact.waGeneral), out: true },
    { icon: <IconPhone className="size-6" />, label: t.call, value: branches[0].phoneDisplay, href: `tel:${branches[0].phone}` },
    { icon: <IconMail className="size-6" />, label: d.contact.email, value: site.email, href: `mailto:${site.email}` },
  ];

  return (
    <>
      {/* on phones: title, form, then the other ways to reach us */}
      <section id="form" className="grid bg-sand-50 pt-[var(--nav)] lg:min-h-svh lg:grid-cols-[39fr_61fr] lg:grid-rows-[1fr_auto]">
        <div className="px-[var(--gutter)] pt-8 pb-8 lg:pt-12">
          <h1 className="display-xl">{d.nav.contact}</h1>
          <p className="lead mt-5 max-w-[460px] text-ink-700">{t.heroP}</p>
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <ContactForm formTitle={t.formTitle} topicLabel={t.topic} />
        </div>
        <ul className="px-[var(--gutter)] py-6 lg:pb-8">
          {ways.map((w) => (
            <li key={w.href} className="border-t border-ink-900/15">
              <a href={w.href} {...(w.out ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group flex items-center gap-4 py-5 text-ink-900 transition-colors hover:text-green-700">
                <span className="text-green-700">{w.icon}</span>
                <span className="text-[17px]">{w.label}</span>
                <span className="ms-auto text-[17px] font-medium underline-offset-4 group-hover:underline">
                  <bdi dir="ltr">{w.value}</bdi>
                </span>
              </a>
            </li>
          ))}
        </ul>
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
