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
      <p className="pay-foot">{t.footer}</p>
    </main>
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
