import Image from "next/image";
import type { ReactNode } from "react";

export type RevealItem = { title: string; body?: ReactNode; image: string; alt?: string };

/**
 * A row of joined, numbered panels: plain text at the top, a large number at the bottom. Hovering (or focusing)
 * a panel fades its photo in behind the text, which turns light. `light` is for dark sections.
 */
export function RevealPanels({ items, light, numbered = true, tall = false, className = "" }: { items: RevealItem[]; light?: boolean; numbered?: boolean; tall?: boolean; className?: string }) {
  const cols = items.length === 4 ? "md:grid-cols-4" : items.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3";
  return (
    <ul
      className={`grid overflow-hidden rounded-card border ${cols} ${className} ${light ? "border-sand-50/20 bg-sand-50/5" : "border-ink-900/15 bg-sand-50"}`}
    >
      {items.map((it, i) => (
        <li
          key={it.title}
          tabIndex={0}
          className={`group relative isolate flex flex-col justify-between overflow-hidden p-6 outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-green-500 md:p-8 ${tall ? "min-h-[70svh] md:min-h-0" : "min-h-[300px] md:min-h-[440px]"} ${
            i ? `border-t md:border-t-0 md:border-s ${light ? "border-sand-50/20" : "border-ink-900/15"}` : ""
          }`}
        >
          <Image
            src={it.image}
            alt={it.alt ?? ""}
            fill
            sizes="(max-width:768px) 100vw, 33vw"
            className="-z-10 scale-105 object-cover opacity-0 transition duration-700 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-ink-900/55 via-ink-900/10 to-ink-900/45 opacity-0 transition duration-700 group-hover:opacity-100 group-focus-visible:opacity-100" />
          <div className={`transition-colors duration-500 group-hover:text-sand-50 group-focus-visible:text-sand-50 ${light ? "text-sand-50" : "text-ink-900"}`}>
            <p className="text-[20px] leading-tight uppercase tracking-[0.02em] md:text-[22px]">{it.title}</p>
            {it.body && (
              <div className={`mt-4 max-w-[340px] text-[16px] leading-[1.45] text-pretty transition-colors duration-500 group-hover:text-sand-50/90 group-focus-visible:text-sand-50/90 ${light ? "text-sand-50/70" : "text-ink-900/65"}`}>
                {it.body}
              </div>
            )}
          </div>
          {numbered && (
          <p
            className={`mt-10 text-[clamp(64px,7vw,80px)] leading-none font-light tracking-[-0.04em] transition-colors duration-500 group-hover:text-sand-50 group-focus-visible:text-sand-50 ${light ? "text-green-300" : "text-green-700"}`}
          >
            {String(i + 1).padStart(2, "0")}
          </p>
          )}
        </li>
      ))}
    </ul>
  );
}
