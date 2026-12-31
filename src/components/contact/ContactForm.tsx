"use client";

import { useEffect, useRef, useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { branches } from "@/content/site";

/** What people write to us about; the choice is sent with the message. */
const TOPICS = [
  { id: "general", en: "General inquiry", ar: "استفسار عام" },
  { id: "machines", en: "Machines", ar: "المعدات" },
  { id: "irrigation", en: "Irrigation", ar: "الري" },
  { id: "service", en: "Parts and service", ar: "قطع الغيار والصيانة" },
  { id: "farm", en: "My whole farm", ar: "مزرعتي كاملة" },
];

/** The contact page's inquiry form: a card standing over a slow drone film of planted fields. Posts to /api/inquiry. */
export function ContactForm({ formTitle, topicLabel }: { formTitle: string; topicLabel: string }) {
  const { d, lang } = useSite();
  const film = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");
  const [bad, setBad] = useState<{ name?: boolean; phone?: boolean }>({});

  // people who ask for less motion see the first frame only
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) film.current?.pause();
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const invalid = {
      name: !String(fd.get("name") || "").trim(),
      phone: String(fd.get("phone") || "").replace(/\D/g, "").length < 7,
    };
    if (invalid.name || invalid.phone) {
      setBad(invalid);
      setErr(d.contact.required);
      form.querySelector<HTMLInputElement>(`[name="${invalid.name ? "name" : "phone"}"]`)?.focus();
      return;
    }
    setBad({});
    setErr("");
    setState("sending");
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(fd.entries()), kind: "general", page: window.location.href, locale: lang }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  const input = (wrong?: boolean) =>
    `h-12 w-full border bg-white px-4 text-[16px] text-ink-900 outline-none transition-[border-color,box-shadow] hover:border-ink-900 focus:border-green-700 focus:shadow-[0_0_0_4px_var(--green-100)] ${wrong ? "border-red-700" : "border-ink-900/45"}`;
  const label = "mb-1.5 block text-[15px] font-medium text-ink-900";

  return (
    <div data-tone="dark" className="relative isolate flex h-full items-center justify-center overflow-hidden bg-green-900 px-[var(--gutter)] py-10 lg:py-8 lg:[@media(max-height:720px)]:py-4">
      <video ref={film} poster="/media/video/contact.webp" autoPlay muted loop playsInline preload="metadata" aria-hidden className="absolute inset-0 -z-10 size-full object-cover">
        <source src="/media/video/contact-m.mp4" type="video/mp4" media="(max-width: 767px)" />
        <source src="/media/video/contact.mp4" type="video/mp4" />
      </video>

      <div className="w-full max-w-[540px] rounded-card bg-sand-50 p-5 text-ink-900 shadow-[0_24px_60px_-20px_rgb(20_34_10/0.55)] md:p-7 lg:[@media(max-height:720px)]:p-5">
        <h2 className="text-[26px] leading-tight font-medium text-ink-900 md:text-[28px]">{formTitle}</h2>
        {state === "sent" ? (
          <div role="status" className="mt-6 rounded-card bg-green-100 p-6 text-ink-900">
            <p className="text-[20px]">{d.contact.sent}</p>
            <p className="mt-2 text-[16px]">{d.contact.sentNote}</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2 lg:[@media(max-height:720px)]:mt-3 lg:[@media(max-height:720px)]:gap-3" noValidate>
            <label className="block sm:col-span-2">
              <span className={label}>{topicLabel}</span>
              <select name="topic" className={`${input()} select`}>
                {TOPICS.map((x) => (
                  <option key={x.id} value={x[lang]}>
                    {x[lang]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={label}>{d.contact.name}</span>
              <input name="name" autoComplete="name" required aria-invalid={bad.name || undefined} className={input(bad.name)} />
            </label>
            <label className="block">
              <span className={label}>{d.contact.phone}</span>
              <input name="phone" type="tel" autoComplete="tel" defaultValue="+218 " required dir="ltr" aria-invalid={bad.phone || undefined} className={input(bad.phone)} />
            </label>
            <label className="block">
              <span className={label}>{d.contact.branch}</span>
              <select name="branch" className={`${input()} select`}>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.city[lang]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={label}>{d.contact.farm}</span>
              <input name="farm" className={input()} />
            </label>
            <label className="block sm:col-span-2">
              <span className={label}>{d.contact.message}</span>
              <textarea name="message" rows={2} className={`${input()} block h-auto py-3`} />
            </label>
            <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            {(err || state === "error") && (
              <p role="alert" className="text-[15px] text-red-700 sm:col-span-2">
                {err || d.contact.error}
              </p>
            )}
            <button type="submit" disabled={state === "sending"} className="h-13 cursor-pointer bg-green-700 px-6 text-[16px] font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-60 sm:col-span-2">
              {state === "sending" ? d.contact.sending : d.contact.send}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
