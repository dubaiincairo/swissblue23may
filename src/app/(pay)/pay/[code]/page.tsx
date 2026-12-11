import { decodePayLink, nowSeconds, PAY_HOTELS } from "@/lib/paylink";
import { isHyperpayConfigured, isTestServer } from "@/lib/hyperpay";
import { BILLING_COUNTRIES, PAY_TEXT, formatSar, payLang } from "../pay-text";
import { ContactCard, PayShell } from "../pay-shell";
import CheckoutForm from "./checkout-form";

// Every visit checks the link's signature and expiry, so this page is never cached.
// (Payment pages only: public site pages stay static, see AGENTS.md "Caching rules".)
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function PayPage({ params, searchParams }: Props) {
  const { code } = await params;
  const query = await searchParams;
  const decoded = decodePayLink(decodeURIComponent(code), nowSeconds());
  const lang = payLang(query.lang, decoded.status === "invalid" ? "ar" : decoded.link.lang);
  const t = PAY_TEXT[lang];
  const langHref = `?lang=${t.otherLang}`;

  if (decoded.status === "invalid") {
    return (
      <PayShell t={t} langHref={langHref}>
        <ContactCard t={t} message={t.errInvalid} />
      </PayShell>
    );
  }
  if (decoded.status === "expired") {
    return (
      <PayShell t={t} langHref={langHref}>
        <ContactCard t={t} message={t.errExpired} />
      </PayShell>
    );
  }

  const { link } = decoded;
  const hotel = PAY_HOTELS[link.hotel];
  if (!isHyperpayConfigured(link.hotel)) {
    return (
      <PayShell t={t} langHref={langHref}>
        <ContactCard t={t} message={t.errNotConfigured} />
      </PayShell>
    );
  }

  const [givenName, ...rest] = link.guestName.split(" ");
  const countryNames = new Intl.DisplayNames([lang], { type: "region" });
  const countries = BILLING_COUNTRIES.map((c) => ({ code: c, name: countryNames.of(c) ?? c }));

  return (
    <PayShell t={t} langHref={langHref}>
      <section className="pay-card">
        <h1>{t.title}</h1>
        <p className="pay-muted">{t.intro}</p>
        <dl className="pay-summary">
          <dt>{t.hotel}</dt>
          <dd>
            {hotel[lang]} – {hotel.city[lang]}
          </dd>
          <dt>{t.booking}</dt>
          <dd>
            <bdi dir="ltr">{link.booking}</bdi>
          </dd>
          <dt>{t.guest}</dt>
          <dd>{link.guestName}</dd>
        </dl>
        <div className="pay-amount">
          {formatSar(link.amount, lang)} {t.sar}
        </div>
        {isTestServer() ? <div className="pay-alert pay-alert-test">{t.test}</div> : null}
      </section>
      <CheckoutForm
        code={code}
        lang={lang}
        t={t}
        countries={countries}
        defaults={{ givenName: givenName ?? "", surname: rest.join(" "), email: link.email }}
      />
    </PayShell>
  );
}
