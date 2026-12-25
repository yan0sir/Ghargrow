"use client";

import { useState } from "react";
import { useSite } from "@/components/providers/SiteProvider";
import { branches } from "@/content/site";

/** The inquiry form on its own (no sheet), in a frosted panel for use over a photo. Posts to /api/inquiry. */
export function ContactForm() {
  const { d, lang } = useSite();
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
        body: JSON.stringify({ ...Object.fromEntries(fd.entries()), topic: d.contact.general, kind: "general", page: window.location.href, locale: lang }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  const input = (wrong?: boolean) =>
    `h-12 w-full rounded-none border bg-sand-50/10 px-4 text-sand-50 outline-none transition placeholder:text-sand-50/45 focus:border-green-300 ${wrong ? "border-red-300" : "border-sand-50/25"}`;
  const label = "mb-1.5 block text-[14px] text-sand-50/75";

  return (
    <div className="rounded-none border border-sand-50/20 bg-ink-900/35 p-6 text-sand-50 backdrop-blur-xl md:p-8">
      <h2 className="text-[22px] leading-tight font-medium">{lang === "ar" ? "اترك بياناتك" : "Leave your details"}</h2>
      {state === "sent" ? (
        <div className="mt-6 border border-green-300/40 bg-green-300/10 p-6">
          <p className="text-[18px]">{d.contact.sent}</p>
          <p className="mt-2 text-sm text-sand-50/75">{d.contact.sentNote}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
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
            <select name="branch" className={`${input()} [&>option]:text-ink-900`}>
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
            <textarea name="message" rows={3} className={`${input()} h-auto py-3`} />
          </label>
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          {(err || state === "error") && (
            <p role="alert" className="text-sm text-red-200 sm:col-span-2">
              {err || d.contact.error}
            </p>
          )}
          <button
            type="submit"
            disabled={state === "sending"}
            className="inline-flex h-12 items-center justify-center rounded-none bg-green-300 px-6 font-medium text-ink-900 transition hover:bg-sand-50 disabled:opacity-60 sm:col-span-2"
          >
            {state === "sending" ? d.contact.sending : d.contact.send}
          </button>
        </form>
      )}
    </div>
  );
}
