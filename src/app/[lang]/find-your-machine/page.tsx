import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, locales } from "@/lib/i18n";
import { getDict } from "@/content/dict";
import { Quiz } from "@/components/interactive/Quiz";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/find-your-machine">): Promise<Metadata> {
  const { lang } = await params;
  return { title: hasLocale(lang) ? getDict(lang).quiz.title : "Find your machine" };
}

export default async function QuizPage({ params }: PageProps<"/[lang]/find-your-machine">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <section data-tone="dark" className="min-h-svh bg-green-900 text-white">
      <div className="wrap pt-24 pb-8 md:pt-28">
        <Quiz />
      </div>
    </section>
  );
}
