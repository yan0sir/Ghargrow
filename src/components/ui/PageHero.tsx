import Image from "next/image";
import { SplitHeading } from "@/components/motion/Reveal";

/** Inner-page opener: sky gradient, giant thin title, optional cutout overlapping the type (ZettaJoule). */
export function PageHero({
  title,
  lead,
  cutout,
  image,
  compact = false,
  children,
}: {
  /** a short block on a solid colour, straight under the header (no full-screen height, no sky gradient) */
  compact?: boolean;
  /** @deprecated section labels removed from the design */
  eyebrow?: string;
  title: string;
  lead?: string;
  cutout?: string;
  image?: string;
  children?: React.ReactNode;
}) {
  if (compact)
    return (
      <section className="bg-sand-50">
        <div className="wrap pt-28 pb-12 md:pt-32 md:pb-16">
          <SplitHeading as="h1" immediate className="display-xl max-w-[14ch]">
            {title}
          </SplitHeading>
          {lead && <p className="lead mt-6 max-w-xl text-ink-700">{lead}</p>}
          {children}
        </div>
      </section>
    );
  return (
    // always one screen tall: the title block, then (if given) the photo fills the rest of the screen
    <section className="sky-gradient relative flex h-svh min-h-[600px] flex-col overflow-hidden">
      <div className={`wrap relative w-full pt-36 md:pt-44 ${image ? "pb-10 md:pb-14" : "flex flex-1 flex-col justify-end pb-16 md:pb-24"}`}>
        <SplitHeading as="h1" immediate className="display-xl relative z-0 max-w-[14ch]">
          {title}
        </SplitHeading>
        {cutout && (
          <div className="pointer-events-none relative z-10 -mt-[12vw] ms-auto w-[78%] md:absolute md:end-[var(--gutter)] md:bottom-10 md:mt-0 md:w-[52%]">
            <Image src={cutout} alt="" width={1600} height={1289} priority sizes="(max-width:768px) 80vw, 50vw" className="h-auto w-full drop-shadow-[0_40px_40px_rgba(20,20,15,0.25)]" />
          </div>
        )}
        {lead && <p className={`lead relative z-10 mt-8 max-w-xl text-ink-700 ${cutout ? "md:mt-[18vw]" : ""}`}>{lead}</p>}
        {children}
      </div>
      {image && (
        <div className="wrap relative min-h-0 w-full flex-1 pb-0">
          <div className="relative h-full overflow-hidden rounded-card bg-sand-200">
            <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
          </div>
        </div>
      )}
    </section>
  );
}
