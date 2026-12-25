import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";
import { ContactForm } from "@/components/contact/ContactForm";
import { LibyaMap } from "@/components/interactive/LibyaMap";
import { IconArrow } from "@/components/ui/Icons";
import { Btn } from "@/components/ui/Btn";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).nav.contact : "Contact" };
}

/*
 * Contact: title, intro and a way into the planner beside the inquiry form; then three ways to reach us as
 * photo cards, and the branches on the map.
 */
const C = {
  en: {
    heroP: "Ask about a machine, a spare part or your whole farm. Our sales team and engineers reply from Benghazi, Sabha and Jalu.",
    waysTitle: "Ways to reach us",
    waysP: "Pick whatever suits you. Most farmers start on WhatsApp.",
    ways: [
      { t: "Ask on WhatsApp", d: "The fastest answer, with prices, availability and delivery.", img: "/media/img/agronomist.webp", cta: "Open WhatsApp" },
      { t: "Visit a branch", d: "See machines and parts in person and meet our engineers.", img: "/media/img/expo-meeting.webp", cta: "See branches" },
      { t: "Email us", d: "For tenders, documents and anything you'd rather put in writing.", img: "/media/img/signing-1.webp", cta: site.email },
    ],
    branchesTitle: "Our branches",
    formP: "Tell us what you grow and how big your farm is. We'll call you back, usually the same day.",
    planP: "Not sure what your land needs? Answer a few questions and see the equipment that fits.",
    planCta: "Plan your farm",
  },
  ar: {
    heroP: "اسأل عن آلة أو قطعة غيار أو مزرعتك كاملة. يرد فريق المبيعات والمهندسون من بنغازي وسبها وجالو.",
    waysTitle: "طرق التواصل معنا",
    waysP: "اختر ما يناسبك. معظم المزارعين يبدؤون عبر واتساب.",
    ways: [
      { t: "اسأل عبر واتساب", d: "أسرع رد، مع الأسعار والتوفر والتوصيل.", img: "/media/img/agronomist.webp", cta: "افتح واتساب" },
      { t: "زر أحد الفروع", d: "شاهد المعدات وقطع الغيار بنفسك والتقِ بمهندسينا.", img: "/media/img/expo-meeting.webp", cta: "الفروع" },
      { t: "راسلنا بالبريد", d: "للمناقصات والمستندات وكل ما تفضّل كتابته.", img: "/media/img/signing-1.webp", cta: site.email },
    ],
    branchesTitle: "فروعنا",
    formP: "أخبرنا بما تزرعه وبمساحة مزرعتك، وسنتصل بك، غالباً في اليوم نفسه.",
    planP: "لست متأكداً مما تحتاجه أرضك؟ أجب عن بضعة أسئلة وشاهد المعدات المناسبة.",
    planCta: "خطّط لمزرعتك",
  },
};

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  const t = C[lang];
  const wayHref = [waLink(site.defaultWhatsapp, d.contact.waGeneral), "#branches", `mailto:${site.email}`];

  return (
    <>
      {/* The form opens the page, beside the title */}
      <section id="form" data-tone="dark" data-green className="bg-green-700 text-sand-50">
        <div className="wrap grid gap-8 pt-28 pb-14 md:pt-32 md:pb-20 lg:grid-cols-12 lg:gap-x-12">
          <div className="lg:col-span-6">
            <h1 className="display-xl text-sand-50!">{d.nav.contact}</h1>
            <p className="lead mt-5 max-w-[500px] text-sand-50/90 md:mt-8">{t.heroP}</p>
            <p className="mt-4 max-w-[500px] text-[17px] leading-[1.45] text-sand-50/90">{t.formP}</p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1">
            <ContactForm />
          </div>
          {/* under the title on a wide screen, its button level with the form's (the form's padding and border);
              after the form on a phone */}
          <div className="max-w-[500px] self-end border-t border-sand-50/30 pt-6 lg:col-span-6 lg:pb-[33px] lg:row-start-2">
            <p className="mb-4 text-[17px] leading-[1.45]">{t.planP}</p>
            <Btn href={href("/find-your-machine", lang)} variant="light">
              {t.planCta}
            </Btn>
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
                  <div className="relative aspect-[8/5] overflow-hidden bg-sand-200">
                    <Image src={w.img} alt="" fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover object-[50%_25%] transition duration-700 group-hover:scale-105" />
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
