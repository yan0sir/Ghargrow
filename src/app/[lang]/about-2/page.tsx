import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { brands, categories, products } from "@/content/catalog";
import { parts } from "@/content/more";
import { branches } from "@/content/site";
import { About2, type About2Copy } from "@/components/about2/About2";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/about-2">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: lang === "ar" ? "من نحن 2" : "About 2",
    description:
      lang === "ar"
        ? "غرغار تجلب معدات CLAAS وWestern وArcusin إلى ليبيا، وتسلّمها وتركّبها وتخدمها من ثلاثة فروع."
        : "Ghargrow brings CLAAS, Western and Arcusin equipment to Libya, then delivers, sets up and services it from three branches.",
  };
}

const HARSEWINKEL = { lat: 51.96, lon: 8.23 }; // CLAAS headquarters
const find = (id: string) => branches.find((b) => b.id === id)!;

export default async function About2Page({ params }: PageProps<"/[lang]/about-2">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const ar = lang === "ar";
  const bz = find("benghazi"),
    sb = find("sabha");

  // every figure is counted from the site's own content
  const t: About2Copy = {
    hl: ar ? ["مبنية حول", "الحقل", "الليبي"] : ["Built around", "the Libyan", "field"],
    lede: ar
      ? "معدات مجرّبة من CLAAS وWestern وArcusin، نسلّمها ونركّبها ونخدمها بفريق واحد في كل ليبيا."
      : "Proven machines from CLAAS, Western and Arcusin, delivered, set up and serviced by one team across Libya.",
    talk: ar ? "تحدث معنا" : "Talk to us",
    servicesBtn: ar ? "خدماتنا" : "Our services",
    pins: [
      { name: ar ? "هارزفينكل" : "Harsewinkel", ...HARSEWINKEL },
      { name: bz.city[lang], lat: bz.lat, lon: bz.lon, side: "end" },
      { name: sb.city[lang], lat: sb.lat, lon: sb.lon },
    ],
    arcs: [
      [0, 1],
      [1, 2],
      [0, 2],
    ],
    photo: "/media/img/field-aerial.webp",
    big: ar ? ["نبيعها.", "نركّبها.", "ونقف", "خلفها."] : ["We sell it.", "We set it up.", "We stand", "behind it."],
    intro: ar
      ? [
          "بدأت غرغار مع المزارعين الليبيين ومع ما يواجهونه كل موسم: الرمال والحرارة وندرة المياه، ومعدات يصعب صيانتها بعيداً عن المدن.",
          "لذلك بنينا الشركة حول الحقل لا حول صالة العرض: تدريب وصيانة دورية وقطع غيار أصلية ومهندسون جاهزون من بنغازي وسبها وجالو.",
        ]
      : [
          "Ghargrow began with Libyan farmers and the problems they face every season: sand, heat, scarce water and machines that are hard to service far from the city.",
          "So we built the company around the field, not the showroom: training, scheduled maintenance, genuine parts and engineers on call from Benghazi, Sabha and Jalu.",
        ],
    links: [
      { label: ar ? "خدماتنا" : "Our services", href: href("/services", lang) },
      { label: ar ? "فروعنا" : "Our branches", href: href("/contact", lang) },
    ],
    stats: [
      { n: branches.length, c: ar ? "فروع في ليبيا" : "Branches across Libya" },
      { n: Object.keys(brands).length, c: ar ? "علامات عالمية شريكة" : "Global partner brands" },
      { n: categories.length, c: ar ? "فئات منتجات" : "Product ranges" },
      { n: products.length, c: ar ? "آلة ونظام في الكتالوج" : "Machines and systems in our catalogue" },
      { n: parts.length, suffix: "+", c: ar ? "قطعة غيار متوفرة" : "Spare parts on the shelf" },
    ],
    scenePhoto: "/media/img/claas-field.webp",
    giant: ar ? "خدماتنا" : "Our services",
    lead: ar ? ["كل ما تحتاجه", "مزرعتك.", "تحت سقف واحد."] : ["Everything your", "farm needs.", "Under one roof."],
    leadP: ar
      ? ["من التسليم والتركيب إلى التدريب والصيانة وقطع الغيار، فريق واحد يرافق آلتك طوال عمرها.", "شريك واحد، ونقطة اتصال واحدة، ومهندسون في ثلاثة فروع."]
      : [
          "From delivery and setup to training, maintenance and parts, one team looks after your machine for its whole working life.",
          "One partner, one point of contact, and engineers in three branches.",
        ],
    cards: ar
      ? [
          { title: ["التسليم", "والتركيب"], body: "كل آلة نبيعها، نسلّمها ونركّبها في موقعك ونهيّئها لظروف أرضك.", icon: "truck" },
          { title: ["خدمة", "ما بعد البيع"], body: "دعم مستمر لضمان أفضل أداء لمعداتك.", icon: "wrench" },
          { title: ["التدريب على", "المنتجات"], body: "تدريب عملي يساعد المزارعين على التشغيل بثقة.", icon: "cap" },
          { title: ["الصيانة", "الدورية"], body: "عناية موثوقة لرفع الكفاءة وتقليل التوقف.", icon: "gear" },
          { title: ["قطع غيار", "أصلية"], body: "قطع الري والجرارات والمكابس متوفرة في فروعنا.", icon: "box" },
        ]
      : [
          { title: ["Delivery", "and setup"], body: "Every machine we sell, we deliver, set up on your land and adapt to local conditions.", icon: "truck" },
          { title: ["After-sales", "service"], body: "Ongoing support to ensure your equipment performs at its best.", icon: "wrench" },
          { title: ["Product", "training"], body: "Practical training to help farmers operate with confidence.", icon: "cap" },
          { title: ["Scheduled", "maintenance"], body: "Reliable care to maximize efficiency and minimize downtime.", icon: "gear" },
          { title: ["Genuine", "spare parts"], body: "Pivot, tractor and baler parts kept on the shelf at our branches.", icon: "box" },
        ],
    pill: { label: ar ? "كل الخدمات" : "All services", href: href("/services", lang) },
    kmh: ar ? "كم/س" : "KM/H",
  };

  return <About2 t={t} />;
}
