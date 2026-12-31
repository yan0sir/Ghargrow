"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSite } from "@/components/providers/SiteProvider";
import { IconWhatsApp } from "@/components/ui/Icons";
import { site } from "@/content/site";
import { waLink } from "@/lib/whatsapp";

/** Floating WhatsApp button: just the icon, "Talk to us" slides out on hover. Hides while an immersive scene is pinned (data-immersive in view). */
export function ContactPill() {
  const { d, contact } = useSite();
  const [hidden, setHidden] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const els = Array.from(document.querySelectorAll("[data-immersive]"));
    if (!els.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only state read after hydration
      setHidden(false);
      return;
    }
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting && e.intersectionRatio > 0.6 ? visible.add(e.target) : visible.delete(e.target)));
        setHidden(visible.size > 0);
      },
      { threshold: [0, 0.6, 1] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  if (contact) return null;
  return (
    <div
      data-tone-ignore
      className={`fixed bottom-4 end-4 z-50 flex items-stretch rounded-control shadow-[0_10px_30px_-10px_rgba(20,20,15,0.45)] transition-all duration-500 md:bottom-6 md:end-6 ${
        hidden ? "pointer-events-none translate-y-24 opacity-0" : ""
      }`}
    >
      <a
        href={waLink(site.defaultWhatsapp, d.contact.waGeneral)}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center bg-whatsapp px-3.5 py-3 text-sand-50 hover:bg-green-800 focus-visible:bg-green-800"
        aria-label={d.nav.talk}
      >
        <IconWhatsApp className="size-6 shrink-0" />
        {/* label hidden until hover / keyboard focus, then slides out */}
        <span className="max-w-0 overflow-hidden text-sm font-medium whitespace-nowrap opacity-0 transition-all duration-300 group-hover:ms-2 group-hover:max-w-[120px] group-hover:opacity-100 group-focus-visible:ms-2 group-focus-visible:max-w-[120px] group-focus-visible:opacity-100">
          {d.nav.talk}
        </span>
      </a>
    </div>
  );
}
