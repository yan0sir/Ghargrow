/*
 * Quiet background drawings for the light sections: farmland seen from the air. "pivot" is an irrigated circle with its
 * planted rings, wheel tracks and its arm; "rows" is a contour-ploughed field, fading out towards the text.
 * Kept still on purpose: a quiet backdrop, nothing to repaint while scrolling.
 * They only fill empty space: the section needs `relative isolate overflow-hidden`, and `side` says which edge is empty.
 */
const r2 = (n: number) => Math.round(n * 100) / 100;

const RINGS = Array.from({ length: 38 }, (_, i) => {
  const r = 34 + i * 12.2;
  const track = i % 6 === 5;
  // broken lines read as planted rows; the unbroken ones are the towers' wheel tracks
  const a = 90 + ((i * 67) % 210);
  return { r: r2(r), track, dash: track ? undefined : `${a} ${5 + ((i * 13) % 17)} ${a * 1.7} ${4 + ((i * 7) % 11)}`, turn: (i * 47) % 360 };
});

const ROWS = Array.from({ length: 46 }, (_, i) => {
  const y = -140 + i * 24;
  const pts = Array.from({ length: 9 }, (_, k) => {
    const x = k * 200;
    return [x, r2(y + 74 * Math.sin(x / 330 + i * 0.045) + 30 * Math.sin(x / 150 - i * 0.07))];
  });
  // smooth curve through the points
  return pts.slice(1).reduce((d, [x, py], k) => `${d}C${pts[k][0] + 100} ${pts[k][1]} ${x - 100} ${py} ${x} ${py}`, `M0 ${pts[0][1]}`);
});

export function FieldTexture({ kind = "pivot", side = "end", className = "" }: { kind?: "pivot" | "rows"; side?: "start" | "end"; className?: string }) {
  if (kind === "rows")
    return (
      <div aria-hidden className={`field-rows pointer-events-none absolute inset-0 -z-10 ${className}`} data-side={side}>
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="size-full" fill="none" stroke="currentColor">
          {ROWS.map((d, i) => (
            <path key={i} d={d} strokeWidth={i % 6 === 0 ? 2.4 : 1.1} />
          ))}
        </svg>
        <div className="field-fade absolute inset-0" />
      </div>
    );
  return (
    <div aria-hidden className={`field-pivot pointer-events-none absolute -z-10 aspect-square ${className}`}>
      <svg viewBox="-500 -500 1000 1000" className="size-full" fill="none" stroke="currentColor">
        <circle r="492" fill="var(--sand-100)" stroke="none" />
        {RINGS.map((x) => (
          <circle key={x.r} r={x.r} strokeWidth={x.track ? 2.4 : 1.1} strokeDasharray={x.dash} transform={`rotate(${x.turn})`} />
        ))}
        <circle r="492" strokeWidth="1.5" />
        <g transform="rotate(-150)">
          <path d="M0 0H492" strokeWidth="3" />
          {[101, 174, 247, 320, 394, 467].map((x) => (
            <path key={x} d={`M${x} -9V9`} strokeWidth="4" />
          ))}
        </g>
        <circle r="7" fill="currentColor" stroke="none" />
      </svg>
    </div>
  );
}
