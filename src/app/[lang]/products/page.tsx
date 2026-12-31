import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { categories, productHref, productsIn } from "@/content/catalog";
import { TURNTABLES } from "@/content/turntables";
import { ProductsBrowser } from "@/components/product/ProductsBrowser";
import { IconArrow } from "@/components/ui/Icons";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/products">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).products.title : "Products" };
}

export default async function ProductsPage({ params }: PageProps<"/[lang]/products">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <>
      <ProductsBrowser
        title={d.products.title}
        explore={lang === "ar" ? "استكشف" : "Explore"}
        view={d.cta.viewProduct}
        viewItem={d.cta.viewItem}
        prev={d.cta.back}
        next={d.cta.next}
        cats={categories.map((c) => ({
          slug: c.slug,
          num: c.num,
          title: c.title[lang],
          intro: c.intro[lang],
          href: href(`/products/${c.slug}`, lang),
          items: productsIn(c.slug).map((p) => ({
            slug: p.slug,
            href: href(productHref(p), lang),
            name: p.name,
            type: p.type[lang],
            summary: p.summary[lang],
            chips: (p.stats?.length ? p.stats.map((s) => s.value) : p.specs.map((s) => (typeof s.value === "string" ? s.value : s.value[lang]))).slice(0, 5),
            video: TURNTABLES.has(p.slug) ? `/tt/${p.slug}.mp4` : undefined,
            poster: TURNTABLES.has(p.slug) ? `/tt/${p.slug}.webp` : (p.card ?? p.image),
          })),
        }))}
      />

      <section data-tone="dark" className="bg-green-900 text-white">
        <Link href={href("/find-your-machine", lang)} className="wrap group grid items-center gap-8 py-20 md:grid-cols-2">
          <p className="display text-white!">{d.home.quizTitle}</p>
          <div className="flex items-center justify-between gap-6 md:justify-end">
            <span className="lead">{d.cta.takeQuiz}</span>
            <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-card bg-white text-ink-900 transition group-hover:bg-green-500">
              <Image src="/media/logo/mark.png" alt="" width={40} height={37} className="opacity-0" />
              <IconArrow className="absolute size-6" />
            </span>
          </div>
        </Link>
      </section>
    </>
  );
}
