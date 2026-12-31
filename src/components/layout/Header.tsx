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
import { gsap } from "@/lib/gsap";
import { Roll } from "@/components/ui/Btn";
import { IconArrow, IconClose } from "@/components/ui/Icons";

export function Header() {
  const { d, lang, openContact } = useSite();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [mega, setMega] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);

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
  ];
  const contact = { label: d.nav.contact, path: "/contact" };
  const link = (on: boolean) => `group flex h-11 items-center gap-1.5 px-3 transition-colors xl:px-4 ${on ? "bg-green-100 text-green-800" : "hover:bg-ink-900/[0.06]"}`;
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
      {/* one solid bar across the page: logo, the links in the middle, then language and contact */}
      <header className="fixed inset-x-0 top-0 z-60 border-b border-ink-900/10 bg-sand-50 text-ink-900" onMouseLeave={() => setMega(false)}>
        <div className="wrap flex h-16 items-center justify-between gap-4 lg:grid lg:h-[72px] lg:grid-cols-[1fr_auto_1fr]">
          <Link href={href("/", lang)} className="flex shrink-0 items-center justify-self-start" aria-label="Ghargrow — home">
            <Image src="/media/logo/lockup.png" alt="Ghargrow Agro-Industries" width={900} height={224} priority className="h-9 w-auto lg:h-10" />
          </Link>

          <nav aria-label={d.nav.menu} className="hidden items-center text-[15px] font-medium whitespace-nowrap lg:flex xl:gap-1">
            {/* hover opens the menu of categories; a click goes to the all-products page */}
            <Link
              href={href("/products", lang)}
              onMouseEnter={() => setMega(true)}
              onFocus={() => setMega(true)}
              onClick={() => setMega(false)}
              aria-current={isActive("/products") ? "page" : undefined}
              aria-expanded={mega}
              className={link(isActive("/products") || mega)}
            >
              <Roll>{d.nav.products}</Roll>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`size-3.5 transition-transform duration-300 ${mega ? "rotate-180" : ""}`} aria-hidden>
                <path d="M5 9l7 7 7-7" />
              </svg>
            </Link>
            {nav.map((n) => (
              <Link key={n.path} href={href(n.path, lang)} aria-current={isActive(n.path) ? "page" : undefined} className={link(isActive(n.path))} onMouseEnter={() => setMega(false)} onFocus={() => setMega(false)}>
                <Roll>{n.label}</Roll>
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 justify-self-end text-[15px] font-medium whitespace-nowrap sm:gap-2" onMouseEnter={() => setMega(false)}>
            <Link href={switchHref} hrefLang={otherLocale(lang)} lang={otherLocale(lang)} className="hidden h-11 items-center px-3 transition-colors hover:bg-ink-900/[0.06] sm:flex">
              {lang === "en" ? "العربية" : "English"}
            </Link>
            {/* the enquiry list, once something is on it */}
            {cart.count > 0 && (
              <button type="button" onClick={() => cart.setOpen(true)} aria-label={`${d.nav.quote} (${cart.count})`} className="relative grid size-11 cursor-pointer place-items-center transition-colors hover:bg-ink-900/[0.06]">
                <CartIcon className="size-5" />
                <span className="absolute end-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-green-700 px-1 text-[11px] leading-[18px] text-white">{cart.count > 99 ? "99+" : cart.count}</span>
              </button>
            )}
            <Link href={href(contact.path, lang)} aria-current={isActive(contact.path) ? "page" : undefined} className="group flex h-11 items-center bg-green-700 px-4 text-white transition-colors hover:bg-green-800 lg:px-5">
              <Roll>{contact.label}</Roll>
            </Link>
            {/* phones and tablets: opens the full-screen menu */}
            <button type="button" onClick={() => setMenu(true)} aria-label={d.nav.menu} aria-expanded={menu} aria-controls="mobile-menu" className="grid size-11 cursor-pointer place-items-center hover:bg-ink-900/[0.06] lg:hidden">
              <span className="flex flex-col gap-[5px]">
                <span className="block h-0.5 w-5 bg-current" />
                <span className="block h-0.5 w-5 bg-current" />
                <span className="block h-0.5 w-5 bg-current" />
              </span>
            </button>
          </div>
        </div>

        {/* Products mega menu */}
        <div className={`absolute inset-x-0 top-full hidden overflow-hidden rounded-b-card bg-sand-50 shadow-[0_24px_40px_-24px_rgba(20,20,15,0.35)] transition-[max-height,visibility] duration-500 lg:block ${mega ? "visible max-h-[640px]" : "invisible max-h-0"}`}>
          <div className="wrap grid grid-cols-5 gap-6 pt-8 pb-10">
            {categories.map((c) => (
              <div key={c.slug}>
                <Link href={href(`/products/${c.slug}`, lang)} className="group block">
                  <div className="relative aspect-square overflow-hidden rounded-card bg-sand-200">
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
                <div className="relative aspect-square overflow-hidden rounded-card bg-sand-200">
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
              {[{ label: d.nav.home, path: "/" }, { label: d.nav.products, path: "/products" }, ...nav, contact].map(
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
