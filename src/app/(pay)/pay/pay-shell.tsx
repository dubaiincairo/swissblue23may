import { whatsappNumber } from "@/lib/whatsapp-numbers";
import type { PayText } from "./pay-text";

export function PayShell({
  t,
  langHref,
  children,
}: Readonly<{ t: PayText; langHref?: string; children: React.ReactNode }>) {
  return (
    <main className="pay-wrap" dir={t.dir} lang={t.dir === "rtl" ? "ar" : "en"}>
      <header className="pay-top">
        <span className="pay-brand">
          <span className="pay-brand-mark" aria-hidden="true">SB</span>
          {t.brand}
        </span>
        {langHref ? (
          <a className="pay-lang" href={langHref} hrefLang={t.otherLang}>
            {t.other}
          </a>
        ) : null}
      </header>
      {children}
      <footer className="pay-trust">
        <div className="pay-trust-logos">
          <PayBrands />
          <span className="pay-trust-sep" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="pay-logo-snb" src="/payments/snb.png" alt={t.bank} title={t.bank} width={109} height={29} />
        </div>
        <p className="pay-terms">
          {t.agree}{" "}
          <a href={t.policyHref} target="_blank" rel="noopener">
            {t.policyLink}
          </a>{" "}
          {t.and}{" "}
          <a href={t.privacyHref} target="_blank" rel="noopener">
            {t.privacyLink}
          </a>
          .
        </p>
        <p className="pay-foot">{t.footer}</p>
      </footer>
    </main>
  );
}

/** Accepted card brands, mada first (mada e-commerce branding guidelines). */
export function PayBrands() {
  return (
    <span className="pay-brands" role="img" aria-label="mada, Visa, Mastercard">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pay-logo-mada" src="/payments/mada.svg" alt="" width={58} height={28} />
      <span className="pay-brand-visa" aria-hidden="true">VISA</span>
      <svg className="pay-brand-mc" viewBox="0 0 36 22" aria-hidden="true" focusable="false">
        <circle cx="14" cy="11" r="9" fill="#EB001B" />
        <circle cx="22" cy="11" r="9" fill="#F79E1B" />
        <path d="M18 3.8a9 9 0 0 1 0 14.4 9 9 0 0 1 0-14.4Z" fill="#FF5F00" />
      </svg>
    </span>
  );
}

export function ContactCard({ t, message }: Readonly<{ t: PayText; message: string }>) {
  return (
    <section className="pay-card">
      <h1>{message}</h1>
      <p className="pay-muted">{t.contact}</p>
      <a className="pay-btn" href={`https://wa.me/${whatsappNumber()}`} rel="noopener noreferrer">
        {t.whatsapp}
      </a>
    </section>
  );
}
