import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, href, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { projects } from "@/content/more";
import { Reveal } from "@/components/motion/Reveal";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/projects">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).projects.title : "Projects" };
}

export default async function ProjectsPage({ params }: PageProps<"/[lang]/projects">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = getDict(lang);
  return (
    <>
      {/* title on the start side, lead and a link on the end side, then a row of three cards */}
      <section className="wrap flex min-h-svh flex-col pt-36 pb-16 md:pt-44">
        <div className="grid gap-8 md:grid-cols-12 md:items-start">
          <h1 className="text-[clamp(44px,5.6vw,80px)] leading-[1.02] font-medium tracking-[-0.035em] md:col-span-7">{d.projects.title}</h1>
          <div className="md:col-span-4 md:col-start-9">
            <p className="text-[clamp(18px,1.5vw,22px)] leading-[1.45] text-ink-900/70">{d.projects.lead}</p>
            <Link href={href("/news", lang)} className="group mt-8 inline-flex h-14 items-stretch">
              <span aria-hidden className="grid w-14 place-items-center bg-green-300 text-ink-900 transition group-hover:bg-green-700 group-hover:text-sand-50">
                <span className="rtl:-scale-x-100">↳</span>
              </span>
              <span className="flex items-center border border-ink-900/15 px-6 text-[16px] text-ink-900 transition group-hover:border-ink-900">{d.news.title}</span>
            </Link>
          </div>
        </div>
        <Reveal stagger={0.1} className="mt-20 grid gap-x-6 gap-y-16 md:mt-auto md:grid-cols-3 md:pt-16">
          {projects.map((p) => (
            <Link key={p.slug} href={href(`/projects/${p.slug}`, lang)} className="group block">
              <div className="relative aspect-[16/9] overflow-hidden bg-sand-200">
                <Image src={p.cover} alt="" fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105" />
              </div>
              <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-ink-900/80">
                <span>{p.place[lang]}</span>
                <span aria-hidden className="size-2.5 rounded-full bg-green-300" />
                <span>{p.type[lang]}</span>
              </p>
              <p className="mt-4 text-[clamp(22px,1.9vw,28px)] leading-[1.2] text-ink-900 transition-colors group-hover:text-green-700">{p.title[lang]}</p>
            </Link>
          ))}
        </Reveal>
      </section>
    </>
  );
}
