import Link from "next/link";
import { href, type Locale } from "@/lib/i18n";
import { SplitHeading } from "@/components/motion/Reveal";
import { MiniPlanner } from "@/components/interactive/MiniPlanner";
import { TractorTurn } from "@/components/scenes/TractorTurn";

/** "Not sure what your land needs?" — the mini farm planner on the home page.
 * On wide screens it holds still for a moment while the tractor from the services scene drives in under the headline. */
export function PlannerSection({ lang }: { lang: Locale }) {
  return (
    <section data-tone="dark" data-green data-planner className="relative z-[1] bg-green-700 text-sand-50">
      <div data-planner-stage className="wrap grid gap-8 py-14 lg:min-h-svh lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:content-center lg:items-stretch lg:[@media(max-height:760px)]:content-start lg:gap-14 lg:pt-[var(--below-nav)] lg:pb-6 lg:[@media(max-height:760px)]:pt-[calc(var(--nav)+24px)]">
        <div className="relative z-10 flex max-w-xl flex-col">
          <SplitHeading className="h2 text-balance text-sand-50! lg:-mt-2">
            {lang === "ar" ? "لست متأكداً مما تحتاجه أرضك؟" : "Not Sure What Your Land Needs?"}
          </SplitHeading>
          <p className="mt-4 max-w-[460px] text-[17px] leading-[1.45] text-pretty text-sand-50/90">
            {lang === "ar" ? "أجب عن ثلاثة أسئلة سريعة وشاهد المعدات التي تحتاجها بنماذج ثلاثية الأبعاد. " : "Answer three quick questions and see the equipment you need in 3D. "}
            <Link href={href("/find-your-machine", lang)} className="text-sand-50 underline underline-offset-4 hover:no-underline">
              {lang === "ar" ? "المخطط الكامل" : "Open the full planner"}
            </Link>
          </p>
          <TractorTurn className="mt-6 h-[56vw] max-h-[340px] lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1" />
        </div>
        <MiniPlanner />
      </div>
      <div data-planner-hold aria-hidden />
    </section>
  );
}
