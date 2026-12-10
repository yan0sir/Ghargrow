import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { site, branches } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import Image from "next/image";
import { ContactForm } from "@/components/contact/ContactForm";
import { LibyaMap } from "@/components/interactive/LibyaMap";
import { PlannerSection } from "@/components/interactive/PlannerSection";
import { IconMail, IconPhone, IconWhatsApp } from "@/components/ui/Icons";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).nav.contact : "Contact" };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <>
      {/* Hero: field photo, headline and direct lines on the start side, the inquiry form on the end side */}
      <section data-tone="dark" className="relative isolate overflow-hidden text-sand-50">
        <Image src="/media/img/team-field.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-black/45 to-black/30 rtl:bg-gradient-to-l" />
        <div className="wrap grid min-h-svh gap-12 pt-32 pb-16 md:grid-cols-12 md:items-center md:pt-36">
          <div className="md:col-span-6">
            <h1 className="max-w-[12ch] text-[clamp(44px,5.6vw,80px)] leading-[1.02] font-medium tracking-[-0.035em]">{d.contact.title}</h1>
            <p className="mt-6 max-w-[460px] text-[18px] leading-[1.5] text-sand-50/85">{d.contact.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={waLink(site.defaultWhatsapp, d.contact.waGeneral)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-3 bg-whatsapp px-6 text-ink-900 hover:brightness-95"
              >
                <IconWhatsApp /> {d.cta.askWhatsapp}
              </a>
              <a href={`tel:${branches[0].phone}`} className="inline-flex h-12 items-center gap-3 border border-sand-50/40 px-6 transition hover:bg-sand-50 hover:text-ink-900">
                <IconPhone /> {d.cta.call}
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px] text-sand-50/85">
              <a href={`mailto:${site.email}`} className="inline-flex items-center gap-2 hover:text-green-300">
                <IconMail /> {site.email}
              </a>
              <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-green-300">Facebook</a>
              <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-green-300">Instagram</a>
              <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-green-300">LinkedIn</a>
            </div>
          </div>
          <div className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-8">
            <ContactForm />
          </div>
        </div>
      </section>

      <PlannerSection lang={lang} />

      <section className="section-y border-t border-ink-900/10 bg-sand-100">
        <div className="wrap">
          <LibyaMap />
        </div>
      </section>
    </>
  );
}
