/* Exploded technical line drawing of the tractor (side view): cab and bonnet lifted off the chassis, dashed guides. */
const lugs = (cx: number, cy: number, r: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    return `M${(cx + c * r).toFixed(1)} ${(cy + s * r).toFixed(1)}L${(cx + c * (r - 9)).toFixed(1)} ${(cy + s * (r - 9)).toFixed(1)}`;
  }).join("");

const spokes = (cx: number, cy: number, r1: number, r2: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`;
  }).join("");

function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={r - 9} />
      <path d={lugs(cx, cy, r, Math.round(r / 2.6))} />
      <circle cx={cx} cy={cy} r={r * 0.55} />
      <circle cx={cx} cy={cy} r={r * 0.47} />
      <circle cx={cx} cy={cy} r={r * 0.18} />
      <path d={spokes(cx, cy, r * 0.18, r * 0.47, 8)} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        return <circle key={i} cx={cx + Math.cos(a) * r * 0.12} cy={cy + Math.sin(a) * r * 0.12} r={1.6} />;
      })}
    </g>
  );
}

export function TractorLineArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 360" className={className} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      {/* dashed guides showing where the lifted parts sit */}
      <g strokeDasharray="3 4" opacity=".55">
        <path d="M236 92V176M352 92V176M392 132V206M500 132V206" />
      </g>

      {/* cab, lifted */}
      <g>
        <path d="M226 92 238 14H352L362 92Z" />
        <path d="M234 86 244 22H346L354 86Z" />
        <path d="M292 22V86M244 52H346" />
        <path d="M232 14H358M240 8H350L356 14M240 8 232 14" />
        <path d="M262 96H330M270 92V100M322 92V100" />
        <rect x="300" y="58" width="30" height="20" rx="3" />
        <path d="M268 58c6 10 16 18 24 20" />
        <circle cx="268" cy="62" r="7" />
      </g>

      {/* bonnet, lifted */}
      <g>
        <path d="M376 132H506c8 0 14 6 14 14v26H376Z" />
        <path d="M384 140H500M384 150H500M384 160H500" opacity=".7" />
        <path d="M498 132v40M508 140v28" />
        <rect x="402" y="142" width="40" height="18" rx="2" />
      </g>

      {/* chassis, engine, cab floor */}
      <g>
        <path d="M200 206H530V244H200Z" />
        <path d="M384 206V180H520V206" />
        <path d="M394 180V206M408 180V206M422 180V206M436 180V206M450 180V206M464 180V206M478 180V206M492 180V206M506 180V206" opacity=".7" />
        <path d="M226 176H366V206H226Z" />
        <path d="M240 176V206M352 176V206M254 190H338" />
        <path d="M530 214H548V238H530M548 210V242" />
        <path d="M200 216H170L156 236M170 228H150M150 222V236" />
        <path d="M352 244V254H392V244" />
      </g>

      {/* fenders */}
      <path d="M150 206c8-50 48-80 100-80s92 30 100 80" />
      <path d="M418 206c4-26 22-40 46-40s42 14 46 40" />

      {/* wheels */}
      <Wheel cx={250} cy={262} r={92} />
      <Wheel cx={464} cy={290} r={64} />

      {/* ground line */}
      <path d="M40 354H540" opacity=".5" />
    </svg>
  );
}
