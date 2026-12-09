"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";

/*
 * First-visit intro (once per session, ~4.5s, skippable by click):
 * a top-down tractor pulls a seed drill across the screen and leaves sown rows behind it.
 */
const ROWS = [-42, -30, -18, -6, 6, 18, 30, 42]; // row offsets across the drill, in viewBox units
const W = 1000;
const S = 2.4; // rig scale: big enough to read as a tractor
const CY = 200; // field centre line

export function Loader() {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const rig = useRef<SVGGElement>(null);
  const reveal = useRef<SVGRectElement>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("gg-intro")) return;
      sessionStorage.setItem("gg-intro", "1");
    } catch {}
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only state read after hydration
    setShow(true);
  }, []);

  const exit = () => {
    if (!ref.current) return;
    gsap.to(ref.current, {
      clipPath: "inset(0 0 100% 0)",
      duration: 0.9,
      ease: "expo.inOut",
      delay: 0.1,
      onComplete: () => setShow(false),
    });
  };

  useEffect(() => {
    if (!show) return;
    // drive: the rig crosses the field; the sown rows are uncovered up to the back of the drill
    const s = { x: -10 };
    const tw = gsap.to(s, {
      x: W + 160 * S + 20,
      duration: 4.2,
      ease: "sine.inOut",
      onUpdate: () => {
        rig.current?.setAttribute("transform", `translate(${s.x.toFixed(1)} ${CY}) scale(${S})`);
        reveal.current?.setAttribute("width", Math.max(0, s.x - 150 * S).toFixed(1));
      },
      onComplete: exit,
    });
    return () => {
      tw.kill();
    };
  }, [show]);

  if (!show) return null;
  return (
    <div ref={ref} onClick={exit} className="fixed inset-0 z-[200] grid place-items-center bg-sand-50" style={{ clipPath: "inset(0 0 0% 0)" }}>
      <svg viewBox={`0 0 ${W} 400`} className="w-full max-w-[1400px]" aria-hidden>
        <defs>
          <clipPath id="gg-sown">
            <rect ref={reveal} x="0" y="0" width="0" height="400" />
          </clipPath>
        </defs>
        {/* sown strip: darker soil band with seed rows */}
        <g clipPath="url(#gg-sown)">
          <rect x="0" y={CY - 48 * S} width={W} height={96 * S} fill="#5b4a33" opacity="0.22" />
          {ROWS.map((y) => (
            <g key={y}>
              <line x1="0" x2={W} y1={CY + y * S} y2={CY + y * S} stroke="#4a3b27" strokeOpacity="0.55" strokeWidth={3.2 * S} />
              <line x1="0" x2={W} y1={CY + (y + 3) * S} y2={CY + (y + 3) * S} stroke="#c9b38d" strokeOpacity="0.7" strokeWidth={1.2 * S} strokeDasharray="5 12" />
            </g>
          ))}
        </g>

        {/* rig, drawn facing +x with the tractor's nose at x = 0 */}
        <g ref={rig} transform={`translate(-10 ${CY}) scale(${S})`}>
          {/* seed drill: red frame, yellow row units, orange hopper */}
          <rect x="-152" y="-50" width="10" height="100" rx="2" fill="#c8342a" />
          {ROWS.map((y) => (
            <rect key={y} x="-158" y={y - 3.5} width="10" height="7" rx="1.5" fill="#f1c21b" stroke="#3a3a3a" strokeWidth="0.8" />
          ))}
          <rect x="-140" y="-22" width="28" height="44" rx="3" fill="#e0561f" />
          <rect x="-136" y="-18" width="20" height="36" rx="2" fill="#f08a3a" />
          <rect x="-112" y="-3" width="22" height="6" fill="#2b2b2b" />
          {/* tractor: dual rear wheels, lime body, white cab roof, black front wheels */}
          {[-1, 1].map((sd) => (
            <g key={sd}>
              <rect x="-88" y={sd > 0 ? 20 : -38} width="34" height="18" rx="4" fill="#1b1b1b" />
              <rect x="-88" y={sd > 0 ? 39 : -57} width="34" height="16" rx="4" fill="#232323" />
              <rect x="-26" y={sd > 0 ? 22 : -34} width="22" height="12" rx="3" fill="#1b1b1b" />
            </g>
          ))}
          <rect x="-90" y="-20" width="88" height="40" rx="9" fill="#aabf12" />
          <rect x="-28" y="-15" width="27" height="30" rx="7" fill="#c2d63a" />
          <rect x="-82" y="-22" width="40" height="44" rx="7" fill="#f6f6f2" stroke="#d6d6cf" strokeWidth="1" />
          <rect x="-45" y="-18" width="3" height="36" fill="#1b1b1b" opacity="0.6" />
          <circle cx="-76" cy="-16" r="2.4" fill="#ff9a1a" />
        </g>
      </svg>
    </div>
  );
}
