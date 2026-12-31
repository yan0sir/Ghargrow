"use client";

import Image from "next/image";
import { useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { branches } from "@/content/site";

/** What people write to us about; each has the photo shown beside the form while it is picked. */
const TOPICS = [
  { id: "general", en: "A question", ar: "سؤال عام", img: "/media/img/team-duo.webp", at: "50% 25%" },
  { id: "machines", en: "Machines", ar: "المعدات", img: "/media/img/dominator-wheat.webp", at: "62% 50%" },
  { id: "irrigation", en: "Irrigation", ar: "الري", img: "/media/img/pivot-sunrise.webp", at: "50% 50%" },
  { id: "service", en: "Parts and service", ar: "قطع الغيار والصيانة", img: "/media/img/og-s-maintenance.webp", at: "45% 50%" },
  { id: "farm", en: "My whole farm", ar: "مزرعتي كاملة", img: "/media/img/aerial-field.webp", at: "60% 50%" },
];

/** The contact page's opening card: the page title over a photo that follows the topic, beside the inquiry form. Posts to /api/inquiry. */
export function ContactForm({ title, intro, formTitle, topicLabel }: { title: string; intro: string; formTitle: string; topicLabel: string }) {
  const { d, lang } = useSite();
  const [topic, setTopic] = useState(TOPICS[0]);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");
  const [bad, setBad] = useState<{ name?: boolean; phone?: boolean }>({});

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
        body: JSON.stringify({ ...Object.fromEntries(fd.entries()), topic: topic[lang], kind: "general", page: window.location.href, locale: lang }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  const input = (wrong?: boolean) =>
    `h-12 w-full border bg-sand-50 px-4 text-[16px] text-ink-900 outline-none transition-[border-color,box-shadow] hover:border-ink-900 focus:border-green-700 focus:shadow-[0_0_0_4px_var(--green-100)] ${wrong ? "border-red-700" : "border-ink-900/45"}`;
  const label = "mb-1.5 block text-[15px] font-medium text-ink-900";

  return (
    <div className="grid overflow-hidden rounded-card bg-white lg:min-h-[max(600px,calc(100svh-72px-2*var(--gutter)))] lg:grid-cols-2">
      <div data-tone="dark" className="relative isolate flex min-h-[300px] flex-col justify-end p-6 text-white md:min-h-[380px] md:p-10">
        {TOPICS.map((x, i) => (
          <Image
            key={x.id}
            src={x.img}
            alt=""
            fill
            priority={i === 0}
            sizes="(max-width:1024px) 100vw, 50vw"
            style={{ objectPosition: x.at }}
            className={`-z-20 object-cover transition-[opacity,scale] duration-700 ${x.id === topic.id ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}
          />
        ))}
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-ink-900/85 via-ink-900/35 to-transparent" />
        <h1 className="display-xl text-white!">{title}</h1>
        <p className="lead mt-4 max-w-[480px]">{intro}</p>
      </div>

      <div className="flex flex-col justify-center p-6 md:p-10">
        <h2 className="text-[26px] leading-tight font-medium text-ink-900 md:text-[30px]">{formTitle}</h2>
        {state === "sent" ? (
          <div role="status" className="mt-6 rounded-card bg-green-100 p-6 text-ink-900">
            <p className="text-[20px]">{d.contact.sent}</p>
            <p className="mt-2 text-[16px]">{d.contact.sentNote}</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 grid gap-x-4 gap-y-5 sm:grid-cols-2" noValidate>
            <fieldset className="sm:col-span-2">
              <legend className={label}>{topicLabel}</legend>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((x) => {
                  const on = x.id === topic.id;
                  return (
                    <button
                      key={x.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTopic(x)}
                      className={`h-11 cursor-pointer border px-4 text-[15px] transition-colors ${on ? "border-green-700 bg-green-700 text-white" : "border-ink-900/25 text-ink-900 hover:border-green-700 hover:bg-green-100"}`}
                    >
                      {x[lang]}
                    </button>
                  );
                })}
              </div>
            </fieldset>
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
