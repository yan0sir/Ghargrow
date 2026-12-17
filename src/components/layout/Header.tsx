"use client";

import { CartIcon, useCart } from "@/components/cart/Cart";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { categories, productsIn } from "@/content/catalog";
import { href, otherLocale } from "@/lib/i18n";
import { site } from "@/content/site";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { toneAt } from "@/lib/backdropTone";
import { gsap } from "@/lib/gsap";
import { Roll } from "@/components/ui/Btn";
import { IconArrow, IconClose } from "@/components/ui/Icons";

export function Header() {
  const { d, lang, openContact } = useSite();
  const pathname = usePathname();
  // the menu bar folds down to its menu button and quote button while scrolling down (never disappears);
  // the button, or getting back near the top, opens it again
  const [folded, setFolded] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mega, setMega] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    let last = window.scrollY,
      raf = 0;
    // every item in the bar (logo, each link, the language switch, the menu button) reads what is actually
    // right behind it (photo, video, 3D sky, section colour) and turns light on dark, dark on light.
    // Set as data-on="dark|light" straight on the element; the colours live in globals.css.
    const ignore = (el: Element) => !!el.closest("header, [data-tone-ignore]");
    const probe = () => {
      raf = 0;
      const items = bar.current?.querySelectorAll<HTMLElement>("[data-tone-item]") ?? [];
      items.forEach((el) => {
        if (mega) return void (el.dataset.on = "light"); // the open mega menu has its own sand panel
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        const t = toneAt(r.left + r.width / 2, r.top + r.height / 2, ignore);
        if (t) el.dataset.on = t;
      });
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 4) return void (raf ||= requestAnimationFrame(probe)); // ignore jitter
      if (y < 120) setFolded(false);
      else if (y > last) setFolded(true);
      last = y;
      if (!raf) raf = requestAnimationFrame(probe);
    };
    probe();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // videos, the farm's day/night sky and late-loading photos change without a scroll
    const tick = window.setInterval(() => {
      if (!document.hidden && !raf) raf = requestAnimationFrame(probe);
    }, 400);
    return () => {
      window.clearInterval(tick);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname, mega]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close menus on navigation
    setMenu(false);
    setMega(false);
  }, [pathname]);

  useEffect(() => {
    if (!menu || !overlay.current) return;
    gsap.fromTo(overlay.current, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.8, ease: "expo.out" });
    gsap.from(overlay.current.querySelectorAll("[data-item]"), { yPercent: 100, opacity: 0, stagger: 0.05, duration: 0.8, delay: 0.15 });
  }, [menu]);

  // the mobile menu: Escape closes it, Tab stays inside, focus goes back to the Menu button
  useFocusTrap(menu, overlay, () => setMenu(false));

  const cart = useCart();
  const switchHref = pathname.replace(/^\/(en|ar)/, `/${otherLocale(lang)}`);
  // Products (with its hover menu) comes first, then these
  const nav = [
    { label: d.nav.services, path: "/services" },
    { label: d.nav.about, path: "/about" },
    { label: d.nav.news, path: "/news" },
    { label: d.nav.careers, path: "/careers" },
    { label: d.nav.contact, path: "/contact" },
  ];
  const isActive = (p: string) => pathname.startsWith(href(p, lang));

  return (
    <>
      {/* first Tab stop on every page: jumps keyboard users past the navigation */}
      <a
        href="#main"
        className="fixed start-4 top-4 z-[200] -translate-y-[200%] bg-green-900 px-5 py-3 text-sm whitespace-nowrap text-sand-50 transition focus:translate-y-0"
      >
        {d.nav.skip}
      </a>
      <header
        ref={bar}
        data-solid={folded || undefined}
        className={`fixed inset-x-0 top-0 z-60 transition-[transform,background-color,color] duration-500 ${
          mega ? "bg-sand-50/95 backdrop-blur-md" : ""
        }`}
        onMouseLeave={() => setMega(false)}
      >
        <div className="wrap flex h-16 items-center justify-between gap-6 md:h-20">
          <Link href={href("/", lang)} data-tone-item className="relative z-10 flex shrink-0 items-center" aria-label="Ghargrow — home">
            {/* both logos are in the page; data-on picks which one shows */}
            <Image src="/media/logo/lockup.png" alt="Ghargrow Agro-Industries" width={900} height={224} priority className="logo-on-light h-9 w-auto md:h-11" />
            <Image src="/media/logo/lockup-light.png" alt="" width={900} height={224} priority className="logo-on-dark h-9 w-auto md:h-11" />
          </Link>

          <div className="flex items-center">

            {/* the menu, at the end of the bar: one black block of small white links ending in the quote button.
                Folded, only the menu button and the quote button show. */}
            <nav aria-label={d.nav.menu} className="flex items-center border border-ink-900/10 bg-sand-50/90 p-1 text-[14px] font-medium text-ink-900 shadow-[0_8px_24px_-12px_rgba(20,20,15,0.25)] backdrop-blur-md">
              {/* menu button: on phones it opens the full-screen menu, on desktop it unfolds the links */}
              <button
                type="button"
                onClick={() => (window.matchMedia("(min-width: 1024px)").matches ? setFolded(false) : setMenu(true))}
                aria-label={d.nav.menu}
                aria-expanded={menu}
                aria-controls="mobile-menu"
                className={`grid h-9 cursor-pointer place-items-center overflow-hidden transition-[width,opacity] duration-500 ease-[var(--ease-out)] hover:bg-ink-900/[0.06] ${folded ? "w-11 opacity-100" : "w-11 opacity-100 lg:w-0 lg:opacity-0"}`}
                tabIndex={folded ? 0 : undefined}
              >
                <span className="flex flex-col gap-[5px]">
                  <span className="block h-px w-5 bg-current" />
                  <span className="block h-px w-5 bg-current" />
                  <span className="block h-px w-5 bg-current" />
                </span>
              </button>
              <div
                className={`hidden overflow-hidden transition-[max-width,opacity] duration-500 ease-[var(--ease-out)] lg:block ${folded ? "max-w-0 opacity-0" : "max-w-[720px] opacity-100"}`}
                inert={folded || undefined}
              >
                <div className="flex items-center whitespace-nowrap">
                  {/* hover opens the menu of categories; a click goes to the all-products page */}
                  <Link
                    href={href("/products", lang)}
                    onMouseEnter={() => setMega(true)}
                    onFocus={() => setMega(true)}
                    onClick={() => setMega(false)}
                    aria-current={isActive("/products") ? "page" : undefined}
                    className={`group flex h-9 items-center px-3 transition-colors hover:bg-ink-900/[0.06] ${isActive("/products") || mega ? "bg-green-100 text-green-800" : ""}`}
                    aria-expanded={mega}
                  >
                    <Roll>{d.nav.products}</Roll>
                  </Link>
                  {nav.map((n) => (
                    <Link
                      key={n.path}
                      href={href(n.path, lang)}
                      aria-current={isActive(n.path) ? "page" : undefined}
                      className={`group flex h-9 items-center px-3 transition-colors hover:bg-ink-900/[0.06] ${isActive(n.path) ? "bg-green-100 text-green-800" : ""}`}
                      onMouseEnter={() => setMega(false)}
                    >
                      <Roll>{n.label}</Roll>
                    </Link>
                  ))}
                  {/* the other language, after a thin divider */}
                  <span aria-hidden className="mx-1 h-4 w-px bg-ink-900/15" />
                  <Link
                    href={switchHref}
                    hrefLang={otherLocale(lang)}
                    lang={otherLocale(lang)}
                    onMouseEnter={() => setMega(false)}
                    className="flex h-9 items-center px-3 transition-colors hover:bg-ink-900/[0.06]"
                  >
                    {lang === "en" ? "العربية" : "English"}
                  </Link>
                </div>
              </div>
              {/* the quote button; once something is on the enquiry list it carries the cart and its count, and opens the list */}
              <button
                type="button"
                onClick={() => (cart.count > 0 ? cart.setOpen(true) : openContact())}
                onMouseEnter={() => setMega(false)}
                aria-label={cart.count > 0 ? `${d.nav.quote} (${cart.count})` : undefined}
                className={`group ms-1 h-9 cursor-pointer items-center gap-2 bg-green-700 px-3 whitespace-nowrap text-white transition-colors hover:bg-green-500 sm:flex md:px-4 ${cart.count > 0 ? "flex" : "hidden"}`}
              >
                {cart.count > 0 && (
                  <span className="relative me-1.5 flex">
                    <CartIcon className="size-[18px]" />
                    <span className="absolute -end-2 -top-1.5 grid min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] leading-4 font-medium text-green-700">
                      {cart.count > 99 ? "99+" : cart.count}
                    </span>
                  </span>
                )}
                <span className="hidden sm:block">
                  <Roll>{d.nav.quote}</Roll>
                </span>
                <IconArrow className="hidden size-3.5 sm:block rtl:rotate-180" />
              </button>
            </nav>
          </div>
        </div>

        {/* Products mega menu */}
        <div className={`hidden overflow-hidden transition-[max-height] duration-500 lg:block ${mega ? "max-h-[640px]" : "max-h-0"}`}>
          <div className="wrap grid grid-cols-5 gap-6 border-t border-ink-900/10 pt-8 pb-16">
            {categories.map((c) => (
              <div key={c.slug}>
                <Link href={href(`/products/${c.slug}`, lang)} className="group block">
                  <div className="relative aspect-square overflow-hidden bg-sand-200">
                    <Image src={c.card ?? c.image} alt="" fill sizes="25vw" className="object-cover transition duration-700 group-hover:scale-105" />
                  </div>
                  <p className="h3 mt-4 group-hover:text-green-700">{c.title[lang]}</p>
                </Link>
                <ul className="mt-2 text-sm">
                  {productsIn(c.slug)
                    .slice(0, 4)
                    .map((p) => (
                      <li key={p.slug}>
                        <Link href={href(`/products/${c.slug}/${p.slug}`, lang)} className="inline-block py-1.5 text-ink-700 hover:text-green-700">
                          {p.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
            {/* spare parts lives under Products */}
            <div>
              <Link href={href("/spare-parts", lang)} className="group block">
                <div className="relative aspect-square overflow-hidden bg-sand-200">
                  <Image src="/media/img/og-c-parts.webp" alt="" fill sizes="20vw" className="object-cover transition duration-700 group-hover:scale-105" />
                </div>
                <p className="h3 mt-4 group-hover:text-green-700">{d.nav.parts}</p>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile overlay menu */}
      {menu && (
        <div
          ref={overlay}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={d.nav.menu}
          data-tone="dark"
          className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-green-900 text-white"
          data-lenis-prevent
        >
          <div className="wrap flex h-16 items-center justify-between">
            <Image src="/media/logo/lockup-light.png" alt="Ghargrow" width={900} height={224} className="h-9 w-auto" />
            <button onClick={() => setMenu(false)} className="p-2" aria-label={d.nav.close}>
              <IconClose className="size-6" />
            </button>
          </div>
          <nav className="wrap mt-8 flex-1">
            <ul className="space-y-1">
              {[{ label: d.nav.home, path: "/" }, { label: d.nav.products, path: "/products" }, ...nav].map(
                (n) => (
                  <li key={n.path} className="overflow-hidden">
                    <Link data-item href={href(n.path, lang)} className="flex items-center justify-between py-2 font-display text-[44px] leading-tight font-light">
                      {n.label}
                      <IconArrow className="size-6 opacity-50" />
                    </Link>
                  </li>
                ),
              )}
            </ul>
            {/* smaller links under the main ones */}
            <ul className="mt-14 space-y-1 font-mono text-[13px] tracking-[0.08em] text-white/70 uppercase">
              <li data-item>
                <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" className="inline-block py-1.5 hover:text-white">
                  LinkedIn
                </a>
              </li>
              <li data-item>
                <Link href={switchHref} hrefLang={otherLocale(lang)} lang={otherLocale(lang)} className="inline-block py-1.5 normal-case hover:text-white">
                  {lang === "en" ? "العربية" : "English"}
                </Link>
              </li>
              <li data-item>
                <Link href={href("/find-your-machine", lang)} className="inline-block py-1.5 hover:text-white">
                  {d.nav.quiz}
                </Link>
              </li>
            </ul>
          </nav>
          <div className="wrap pt-12 pb-8">
            <button onClick={() => (setMenu(false), cart.count > 0 ? cart.setOpen(true) : openContact())} className="flex h-12 w-full items-center justify-between bg-white px-5 text-[15px] font-medium text-ink-900">
              {d.nav.quote}
              <IconArrow className="size-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
