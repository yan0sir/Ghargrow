import Image from "next/image";

/** A field photo filling a section edge to edge, darkened so white text reads on it. The section needs `relative isolate`. */
export function FieldPhoto({ src, position = "center" }: { src: string; position?: string }) {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-green-900">
      <Image src={src} alt="" fill sizes="100vw" className="object-cover" style={{ objectPosition: position }} />
      <div className="absolute inset-0 bg-ink-900/60" />
    </div>
  );
}
