import Link from "next/link";
import { href, type Locale } from "@/lib/i18n";
import { SplitHeading } from "@/components/motion/Reveal";
import { MiniPlanner } from "@/components/interactive/MiniPlanner";

/** "Not sure what your land needs?" — the mini farm planner, shared by Home and Contact. */
export function PlannerSection({ lang }: { lang: Locale }) {
  return (
    <section data-tone="dark" data-green className="bg-green-700 text-sand-50">
      <div className="wrap grid gap-8 py-14 lg:min-h-svh lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:content-center lg:items-center lg:[@media(max-height:760px)]:content-start lg:gap-14 lg:pt-20 lg:pb-6 lg:[@media(max-height:760px)]:pt-[74px]">
        <div className="max-w-xl">
          <SplitHeading className="h2 text-balance text-sand-50!">
            {lang === "ar" ? "لست متأكداً مما تحتاجه أرضك؟" : "Not Sure What Your Land Needs?"}
          </SplitHeading>
          <p className="mt-4 max-w-[460px] text-[17px] leading-[1.45] text-pretty text-sand-50/90">
            {lang === "ar" ? "أجب عن ثلاثة أسئلة سريعة وشاهد المعدات التي تحتاجها بنماذج ثلاثية الأبعاد. " : "Answer three quick questions and see the equipment you need in 3D. "}
            <Link href={href("/find-your-machine", lang)} className="text-sand-50 underline underline-offset-4 hover:no-underline">
              {lang === "ar" ? "المخطط الكامل" : "Open the full planner"}
            </Link>
          </p>
        </div>
        <MiniPlanner />
      </div>
    </section>
  );
}
