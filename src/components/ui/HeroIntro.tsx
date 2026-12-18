/**
 * The intro under a page hero: a full-width rule, a small label with a square on the start side,
 * and on the end side, behind a thin vertical line, the intro in regular weight with an optional link.
 */
export function HeroIntro({ label, text, link }: { label: string; text: string; link?: { href: string; label: string } }) {
  return (
    <div className="mt-16 border-t border-ink-900/15 pt-10 md:mt-20 md:pt-14">
      <div className="grid gap-6 md:grid-cols-12">
        <p className="flex items-center gap-2.5 self-start text-[15px] md:col-span-4 md:pt-2">
          <span aria-hidden className="size-2 bg-green-700" />
          {label}
        </p>
        <div className="md:col-span-8 md:col-start-5 md:border-s md:border-ink-900/15 md:ps-10 lg:col-span-7 lg:col-start-5">
          <p className="font-display text-[clamp(20px,1.9vw,28px)] leading-[1.35] font-normal tracking-[-0.015em] text-pretty text-ink-900">{text}</p>
          {link && (
            <a href={link.href} className="group mt-8 inline-flex items-center gap-3 border-b border-green-700/50 pb-1.5 text-[16px] font-medium text-green-700 transition-colors hover:border-green-700">
              {link.label}
              {/* a down-then-across arrow */}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="size-5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden>
                <path d="M15 10l5 5-5 5" />
                <path d="M4 4v10a1 1 0 0 0 1 1h15" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
