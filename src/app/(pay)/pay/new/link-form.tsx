"use client";

import { useEffect, useRef, useState } from "react";

const HOTELS = [
  { value: "heraa", label: "Swiss Blue Heraa — Jeddah | سويس بلو حراء" },
  { value: "alzahraa", label: "Swiss Blue Alzahraa — Jeddah | سويس بلو الزهراء" },
  { value: "vinas", label: "Vinas by Swiss Blue — Riyadh | ڤيناس" },
  { value: "tulip", label: "Tulip by Swiss Blue — Riyadh | توليب" },
];
const KEY_STORE = "sb-paylink-key";

type Result = { url: string; test: boolean; link: { amount: string; booking: string; guestName: string; lang: string; expiresAt: number } };

function guestMessage(r: Result): string {
  const until = new Date(r.link.expiresAt * 1000);
  if (r.link.lang === "en") {
    const when = until.toLocaleString("en-GB", { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" });
    return `Dear ${r.link.guestName},\nPlease use this secure link to pay SAR ${r.link.amount} for booking ${r.link.booking} at Swiss Blue:\n${r.url}\nThe link is valid until ${when} (Riyadh time). Cards: mada, Visa, Mastercard.`;
  }
  const when = until.toLocaleString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" });
  return `مرحبًا ${r.link.guestName}،\nلدفع مبلغ ${r.link.amount} ر.س لحجزك رقم ${r.link.booking} في سويس بلو، استخدم الرابط الآمن:\n${r.url}\nالرابط صالح حتى ${when} بتوقيت الرياض. البطاقات: مدى، فيزا، ماستركارد.`;
}

export default function LinkForm() {
  const keyRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ hotel: "heraa", booking: "", amount: "", guestName: "", email: "", lang: "ar", hours: "48" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    // Remember the staff key for this browser tab only (filled into the DOM input, not React state).
    const saved = sessionStorage.getItem(KEY_STORE);
    if (saved && keyRef.current) keyRef.current.value = saved;
  }, []);

  const set = (name: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [name]: e.target.value }));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setBusy(true);
    const key = keyRef.current?.value ?? "";
    try {
      const res = await fetch("/api/pay/link", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-paylink-key": key },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<Result> & { error?: string };
      if (!res.ok || !data.url || !data.link) {
        setError(data.error ?? `Error ${res.status}`);
        if (res.status === 401) sessionStorage.removeItem(KEY_STORE);
        return;
      }
      sessionStorage.setItem(KEY_STORE, key);
      setResult(data as Result);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  }

  const message = result ? guestMessage(result) : "";

  return (
    <main className="pay-wrap" dir="ltr" lang="en">
      <header className="pay-top">
        <span className="pay-brand">
          <span className="pay-brand-mark" aria-hidden="true">SB</span>
          Swiss Blue · Payment link
        </span>
      </header>

      <form className="pay-card" onSubmit={submit}>
        <h1>New guest payment link</h1>
        <p className="pay-muted">Card payment through HyperPay (mada, Visa, Mastercard). The guest pays the exact amount below.</p>
        <div className="pay-grid" style={{ marginTop: 14 }}>
          <div className="pay-field pay-full">
            <label htmlFor="key">Staff key</label>
            <input id="key" type="password" required autoComplete="current-password" ref={keyRef} />
          </div>
          <div className="pay-field pay-full">
            <label htmlFor="hotel">Hotel</label>
            <select id="hotel" value={form.hotel} onChange={set("hotel")}>
              {HOTELS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>
          <div className="pay-field">
            <label htmlFor="booking">PMS booking number</label>
            <input id="booking" required pattern="[A-Za-z0-9]{1,20}" maxLength={20} value={form.booking} onChange={set("booking")} />
          </div>
          <div className="pay-field">
            <label htmlFor="amount">Amount (SAR)</label>
            <input id="amount" required inputMode="decimal" pattern="[0-9,]+(\.[0-9]{1,2})?" value={form.amount} onChange={set("amount")} />
          </div>
          <div className="pay-field">
            <label htmlFor="guestName">Guest name</label>
            <input id="guestName" required minLength={2} maxLength={80} value={form.guestName} onChange={set("guestName")} />
          </div>
          <div className="pay-field">
            <label htmlFor="email">Guest email</label>
            <input id="email" type="email" required maxLength={254} value={form.email} onChange={set("email")} />
          </div>
          <div className="pay-field">
            <label htmlFor="lang">Guest language</label>
            <select id="lang" value={form.lang} onChange={set("lang")}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="pay-field">
            <label htmlFor="hours">Link valid for</label>
            <select id="hours" value={form.hours} onChange={set("hours")}>
              <option value="6">6 hours</option>
              <option value="24">24 hours</option>
              <option value="48">48 hours</option>
              <option value="72">3 days</option>
              <option value="168">7 days</option>
            </select>
          </div>
        </div>
        {error ? <div className="pay-alert pay-alert-error">{error}</div> : null}
        <button className="pay-btn" type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create payment link"}
        </button>
      </form>

      {result ? (
        <section className="pay-card">
          <h2>Link ready</h2>
          {result.test ? <div className="pay-alert pay-alert-test">HyperPay TEST server: no real money is charged.</div> : null}
          <textarea className="pay-output" readOnly value={result.url} style={{ marginTop: 10 }} />
          <div className="pay-row">
            <button type="button" className="pay-btn" onClick={() => copy(result.url, "link")}>
              {copied === "link" ? "Copied ✓" : "Copy link"}
            </button>
            <a className="pay-btn pay-btn-outline" href={result.url} target="_blank" rel="noopener noreferrer">
              Open link
            </a>
          </div>
          <h2 style={{ marginTop: 18 }}>Message for the guest</h2>
          <textarea className="pay-output" readOnly value={message} style={{ minHeight: 140 }} dir={result.link.lang === "ar" ? "rtl" : "ltr"} />
          <div className="pay-row">
            <button type="button" className="pay-btn" onClick={() => copy(message, "message")}>
              {copied === "message" ? "Copied ✓" : "Copy message"}
            </button>
            <a
              className="pay-btn pay-btn-outline"
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Share on WhatsApp
            </a>
          </div>
          <p className="pay-muted" style={{ marginTop: 12 }}>
            When the guest pays, a note arrives in Chatwoot (label دفع) and an email goes to reservations. Record the payment on
            the booking in the PMS.
          </p>
        </section>
      ) : null}
    </main>
  );
}
