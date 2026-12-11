"use client";

import { useEffect, useRef, useState } from "react";
import type { PayText } from "../pay-text";
import { PayBrands } from "../pay-shell";

type Props = {
  code: string;
  lang: "ar" | "en";
  t: PayText;
  countries: Array<{ code: string; name: string }>;
  defaults: { givenName: string; surname: string; email: string };
};

type Checkout = { checkoutId: string; integrity: string; scriptUrl: string };

declare global {
  interface Window {
    wpwlOptions?: Record<string, unknown>;
  }
}

const ERRORS: Record<string, keyof PayText> = {
  billing: "errBilling",
  expired: "errExpired",
  invalid_link: "errInvalid",
  too_many: "errTooMany",
  not_configured: "errNotConfigured",
};

export default function CheckoutForm({ code, lang, t, countries, defaults }: Readonly<Props>) {
  const [fields, setFields] = useState({
    givenName: defaults.givenName,
    surname: defaults.surname,
    email: defaults.email,
    street1: "",
    city: "",
    state: "",
    postcode: "",
    country: "SA",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const widgetRef = useRef<HTMLDivElement>(null);

  // Step 2: load HyperPay's widget for this checkout (SRI integrity + anonymous CORS, as HyperPay requires).
  useEffect(() => {
    if (!checkout || !widgetRef.current) return;
    window.wpwlOptions = {
      paymentTarget: "_top",
      locale: lang,
      style: "card",
      brandDetection: true,
      brandDetectionPriority: ["MADA", "VISA", "MASTER"],
    };
    const form = document.createElement("form");
    // Absolute URL: the widget hands this to HyperPay as shopperResultUrl; a relative one sends
    // the guest back to HyperPay's own host after 3-D Secure.
    form.action = `${window.location.origin}/pay/${code}/result`;
    form.className = "paymentWidgets";
    form.setAttribute("data-brands", "MADA VISA MASTER");
    widgetRef.current.replaceChildren(form);

    const script = document.createElement("script");
    script.src = checkout.scriptUrl;
    script.integrity = checkout.integrity;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.onerror = () => setError(t.errGateway);
    document.body.appendChild(script);
    widgetRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    return () => {
      script.remove();
    };
  }, [checkout, code, lang, t.errGateway]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/pay/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, ...fields }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<Checkout> & { status?: string; error?: string };
      if (data.status === "paid") {
        setPaid(true);
      } else if (res.ok && data.checkoutId && data.integrity && data.scriptUrl) {
        setCheckout({ checkoutId: data.checkoutId, integrity: data.integrity, scriptUrl: data.scriptUrl });
      } else {
        const key = ERRORS[data.error ?? ""] ?? "errGateway";
        setError(String(t[key]));
      }
    } catch {
      setError(t.errGateway);
    } finally {
      setBusy(false);
    }
  }

  const set = (name: keyof typeof fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields((f) => ({ ...f, [name]: e.target.value }));

  if (paid) {
    return (
      <section className="pay-card">
        <div className="pay-alert pay-alert-ok">{t.alreadyPaid}</div>
      </section>
    );
  }

  if (checkout) {
    return (
      <section className="pay-card">
        <h2>{t.cardTitle}</h2>
        <PayBrands />
        <div className="pay-widget" ref={widgetRef} />
        {error ? <div className="pay-alert pay-alert-error">{error}</div> : null}
        <p className="pay-secure">🔒 {t.secure}</p>
      </section>
    );
  }

  return (
    <form className="pay-card" onSubmit={submit} noValidate={false}>
      <h2>{t.billingTitle}</h2>
      <p className="pay-muted" style={{ marginTop: -6, marginBottom: 12 }}>
        {t.billingNote}
      </p>
      <div className="pay-grid">
        <div className="pay-field">
          <label htmlFor="givenName">{t.givenName}</label>
          <input id="givenName" required maxLength={48} autoComplete="given-name" value={fields.givenName} onChange={set("givenName")} />
        </div>
        <div className="pay-field">
          <label htmlFor="surname">{t.surname}</label>
          <input id="surname" required maxLength={48} autoComplete="family-name" value={fields.surname} onChange={set("surname")} />
        </div>
        <div className="pay-field pay-full">
          <label htmlFor="email">{t.email}</label>
          <input id="email" type="email" dir="ltr" required maxLength={128} autoComplete="email" value={fields.email} onChange={set("email")} />
        </div>
        <div className="pay-field pay-full">
          <label htmlFor="street1">{t.street}</label>
          <input id="street1" required minLength={2} maxLength={100} autoComplete="street-address" value={fields.street1} onChange={set("street1")} />
        </div>
        <div className="pay-field">
          <label htmlFor="city">{t.city}</label>
          <input id="city" required minLength={2} maxLength={48} autoComplete="address-level2" value={fields.city} onChange={set("city")} />
        </div>
        <div className="pay-field">
          <label htmlFor="state">{t.state}</label>
          <input id="state" required minLength={2} maxLength={48} autoComplete="address-level1" value={fields.state} onChange={set("state")} />
        </div>
        <div className="pay-field">
          <label htmlFor="postcode">{t.postcode}</label>
          <input
            id="postcode"
            dir="ltr"
            required
            pattern="[A-Za-z0-9 \-]{3,16}"
            maxLength={16}
            autoComplete="postal-code"
            value={fields.postcode}
            onChange={set("postcode")}
          />
        </div>
        <div className="pay-field">
          <label htmlFor="country">{t.country}</label>
          <select id="country" required autoComplete="country" value={fields.country} onChange={set("country")}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error ? <div className="pay-alert pay-alert-error">{error}</div> : null}
      <button className="pay-btn" type="submit" disabled={busy}>
        {busy ? t.loading : t.continue}
      </button>
      <p className="pay-secure">🔒 {t.secure}</p>
    </form>
  );
}
