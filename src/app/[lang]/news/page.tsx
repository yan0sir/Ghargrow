import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { posts } from "@/content/more";
import { Reveal } from "@/components/motion/Reveal";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/news">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).news.title : "News" };
}

export default async function NewsPage({ params }: PageProps<"/[lang]/news">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <>
      {/* title on the start side, lead on the end side, then cards in threes */}
      <section className="wrap flex min-h-svh flex-col pt-36 pb-16 md:pt-44">
        <div className="grid gap-6 md:grid-cols-12 md:items-start">
          <h1 className="text-[clamp(44px,5vw,80px)] leading-[1.05] font-light tracking-[-0.03em] text-ink-900 md:col-span-7">{d.news.title}</h1>
          <p className="max-w-[540px] text-[clamp(17px,1.35vw,20px)] leading-[1.45] text-ink-900/65 md:col-span-5 md:col-start-8 md:pt-2">{d.news.lead}</p>
        </div>
        <Reveal stagger={0.1} className="mt-16 grid gap-x-6 gap-y-16 md:mt-auto md:grid-cols-3 md:pt-16">
          {posts.map((p) => (
            <Link key={p.slug} href={href(`/news/${p.slug}`, lang)} className="group block">
              <div className="relative aspect-[19/10] overflow-hidden bg-sand-200">
                <Image src={p.cover} alt="" fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105" />
              </div>
              <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[16px] text-ink-900">
                <span>{p.date}</span>
                <span aria-hidden className="size-2.5 rounded-full bg-green-300" />
                <span>{d.nav.news}</span>
              </p>
              <p className="mt-5 text-[clamp(22px,2vw,30px)] leading-[1.25] font-light text-ink-900 transition-colors group-hover:text-green-700">{p.title[lang]}</p>
            </Link>
          ))}
        </Reveal>
      </section>
    </>
  );
}
