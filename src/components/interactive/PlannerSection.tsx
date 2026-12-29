import Link from "next/link";
import { href, type Locale } from "@/lib/i18n";
import { SplitHeading } from "@/components/motion/Reveal";
import { MiniPlanner } from "@/components/interactive/MiniPlanner";

/** "Not sure what your land needs?" — the mini farm planner, shared by Home and Contact. */
export function PlannerSection({ lang }: { lang: Locale }) {
  return (
    <section data-tone="dark" data-green className="bg-green-700 text-sand-50">
      <div className="wrap py-16 md:py-20">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-8">
          <SplitHeading className="h2 text-balance text-sand-50! lg:col-span-8">
            {lang === "ar" ? "لست متأكداً مما تحتاجه أرضك؟" : "Not Sure What Your Land Needs?"}
          </SplitHeading>
          <p className="max-w-[460px] text-[17px] leading-[1.45] text-pretty text-sand-50/90 lg:col-span-4">
            {lang === "ar" ? "اختر محصولك ومساحتك واحتياجاتك، وشاهد المعدات المقترحة فوراً. " : "Pick your crop, land size and needs, and see the equipment you need right away. "}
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
