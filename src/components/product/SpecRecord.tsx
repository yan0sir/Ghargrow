"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/*
 * "The numbers", laid out like the referenced harvest-record section:
 * left (sticky): a big two-line heading with an italic word, a live counter and a row of ticks that fill as you scroll;
 * right: a framed photo with a caption, a spec table with dark header cells and soft rounded cells, two short paragraphs.
 */
type Row = { label: string; value: string };

export function SpecRecord({
  rows,
  photo,
  caption,
  heading,
  counter,
  cols,
  paras,
  olive,
}: {
  rows: Row[];
  photo: string;
  caption: string;
  heading: { line1: string; pre: string; em: string };
  counter: string;
  cols: [string, string];
  paras: string[];
  olive: string;
}) {
  const wrap = useRef<HTMLElement>(null);
  const [n, setN] = useState(1);

  // ticks follow scroll progress through the section
  useEffect(() => {
    const el = wrap.current!;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight * 0.4);
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / span));
      setN(Math.max(1, Math.min(rows.length, Math.round(p * (rows.length - 1)) + 1)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [rows.length]);

  const pad = (x: number) => String(x).padStart(2, "0");
  return (
    <section ref={wrap} className="bg-[#efece6]">
      <div className="wrap grid gap-12 py-20 md:grid-cols-2 md:gap-16 md:py-28">
        {/* left: sticky heading + scroll counter */}
        <div className="md:sticky md:top-32 md:self-start">
          <h2 className="text-[clamp(44px,5vw,76px)] leading-[0.98] font-medium tracking-[-0.045em] text-ink-900">
            {heading.line1}
            <br />
            {heading.pre} <em className="font-serif font-normal italic tracking-[-0.02em]">{heading.em}</em>
          </h2>
          <div className="mt-14 md:mt-20">
            <output aria-live="polite" className="font-mono text-[13px] tracking-[0.08em] text-ink-900">
              {counter} {pad(n)} / {pad(rows.length)}
            </output>
            <div aria-hidden className="mt-4 flex items-end gap-[5px]">
              {rows.map((_, i) => (
                <i
                  key={i}
                  className={`block w-[18px] rounded-[1px] transition-all duration-300 ${i < n ? "h-12" : "h-3.5"}`}
                  style={{ background: i === n - 1 ? "#9a5a34" : i < n ? "#2f2f2c" : "#cfcbc3" }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* right: photo, table, paragraphs */}
        <div>
          <figure>
            <div className="relative aspect-[5/3] overflow-hidden rounded-[10px] bg-sand-200">
              <Image src={photo} alt="" fill sizes="(max-width:768px) 92vw, 46vw" className="object-cover sepia-[.15]" />
            </div>
            <figcaption className="mt-3 text-center font-mono text-[12px] tracking-[0.08em] text-ink-900/60">{caption}</figcaption>
          </figure>

          <table className="mt-12 w-full border-separate border-spacing-[6px] text-[16px]">
            <thead>
              <tr>
                {cols.map((c) => (
                  <th key={c} scope="col" className="rounded-[6px] bg-[#1b1b18] px-4 py-3 text-start font-mono text-[12px] font-medium tracking-[0.08em] text-sand-50">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.label}>
                  <td className={`rounded-[6px] px-4 py-4 align-top transition-colors duration-300 ${i === n - 1 ? "bg-[#e2ddd2]" : "bg-[#e6e3dc]"} text-ink-900/85`}>{r.label}</td>
                  <td
                    className={`rounded-[6px] px-4 py-4 align-top text-[18px] font-medium tracking-[-0.01em] transition-colors duration-300 ${i === n - 1 ? "bg-[#e2ddd2]" : "bg-[#e6e3dc]"}`}
                    style={{ color: i === n - 1 ? olive : "#14140f" }}
                  >
                    {r.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-12 grid gap-8 text-[17px] leading-[1.55] text-ink-900/85 sm:grid-cols-2">
            {paras.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
