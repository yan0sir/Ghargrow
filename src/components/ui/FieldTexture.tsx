/*
 * Backdrop for the light sections of Services and About: fine sand grain with the soft shadow of wheat falling in from an
 * empty corner. The section needs `relative isolate overflow-hidden`; `from` is the corner that has room for it.
 */
type Corner = "top-end" | "bottom-end" | "bottom-start" | "top-start";

export function FieldTexture({ from, variant = 1 }: { from: Corner; variant?: 1 | 2 }) {
  return (
    <div aria-hidden className="field-grain pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="field-shadow" data-from={from} style={{ backgroundImage: `url(/media/texture/wheat-shadow-${variant}.webp)` }} />
    </div>
  );
}
