import { after } from "next/server";
import { redirect } from "next/navigation";
import { decodePayLink, merchantTransactionId, nowSeconds, PAY_HOTELS } from "@/lib/paylink";
import { CHECKOUT_ID_RE, getPaymentStatus, isTestServer, type PaymentStatus } from "@/lib/hyperpay";
import { sendPaymentAlert, toPaymentAlert } from "@/lib/payment-alert";
import { PAY_TEXT, formatSar, payLang } from "../../pay-text";
import { ContactCard, PayShell } from "../../pay-shell";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

/** HyperPay sends the guest here with ?id=<checkout id>&resourcePath=…; the status is read server-side (step 3). */
export default async function PayResultPage({ params, searchParams }: Props) {
  const { code } = await params;
  const query = await searchParams;
  const decoded = decodePayLink(decodeURIComponent(code), nowSeconds());
  if (decoded.status === "invalid") {
    const t = PAY_TEXT.ar;
    return (
      <PayShell t={t}>
        <ContactCard t={t} message={t.errInvalid} />
      </PayShell>
    );
  }
  // An expired link may still come back here: the checkout was opened before the expiry.
  const { link } = decoded;
  const lang = payLang(query.lang, link.lang);
  const t = PAY_TEXT[lang];
  const checkoutId = typeof query.id === "string" ? query.id : "";
  if (!CHECKOUT_ID_RE.test(checkoutId)) redirect(`/pay/${code}`);

  let status: PaymentStatus | null = null;
  try {
    status = await getPaymentStatus(checkoutId, link.hotel);
  } catch (error) {
    console.error("[pay] status failed", error instanceof Error ? error.message : error);
  }
  // The checkout must belong to this link (same reference and amount), or the result is not shown as paid.
  const matches =
    status !== null &&
    status.merchantTransactionId === merchantTransactionId(link) &&
    Number(status.amount) === Number(link.amount);
  const outcome = !status ? "unknown" : status.outcome === "failed" || matches ? status.outcome : "unknown";

  if ((outcome === "paid" || outcome === "review") && status) {
    const alert = toPaymentAlert(status, { name: link.guestName, email: link.email }, "result-page");
    if (alert) after(() => sendPaymentAlert(alert));
  }

  const hotel = PAY_HOTELS[link.hotel];
  const langHref = `?id=${encodeURIComponent(checkoutId)}&lang=${t.otherLang}`;
  const summary = (
    <dl className="pay-summary">
      <dt>{t.hotel}</dt>
      <dd>
        {hotel[lang]} – {hotel.city[lang]}
      </dd>
      <dt>{t.booking}</dt>
      <dd>
        <bdi dir="ltr">{link.booking}</bdi>
      </dd>
      <dt>{t.amount}</dt>
      <dd>
        {formatSar(link.amount, lang)} {t.sar}
      </dd>
      {status?.brand && outcome !== "unknown" ? (
        <>
          <dt>{t.card}</dt>
          <dd>
            <bdi dir="ltr">
              {status.brand} {status.last4 ? `•••• ${status.last4}` : ""}
            </bdi>
          </dd>
        </>
      ) : null}
      {status?.paymentId && (outcome === "paid" || outcome === "review") ? (
        <>
          <dt>{t.reference}</dt>
          <dd>
            <bdi dir="ltr">{status.paymentId}</bdi>
          </dd>
        </>
      ) : null}
    </dl>
  );

  const view = {
    paid: { icon: "✓", cls: "pay-status-ok", title: t.paidTitle, text: t.paidText },
    review: { icon: "✓", cls: "pay-status-ok", title: t.paidTitle, text: t.reviewText },
    pending: { icon: "…", cls: "pay-status-wait", title: t.pendingTitle, text: t.pendingText },
    failed: { icon: "✕", cls: "pay-status-fail", title: t.failedTitle, text: t.failedText },
    unknown: { icon: "?", cls: "pay-status-wait", title: t.unknownTitle, text: t.unknownText },
  }[outcome];

  return (
    <PayShell t={t} langHref={langHref}>
      <section className="pay-card">
        <div className={`pay-status-icon ${view.cls}`} aria-hidden="true">
          {view.icon}
        </div>
        <h1>{view.title}</h1>
        <p className="pay-muted">{view.text}</p>
        {summary}
        {isTestServer() ? <div className="pay-alert pay-alert-test">{t.test}</div> : null}
        {outcome === "failed" && decoded.status === "ok" ? (
          <a className="pay-btn" href={`/pay/${code}?lang=${lang}`}>
            {t.retry}
          </a>
        ) : null}
        {outcome === "pending" || outcome === "unknown" ? (
          <a className="pay-btn pay-btn-outline" href={`?id=${encodeURIComponent(checkoutId)}&lang=${lang}`}>
            {t.refresh}
          </a>
        ) : null}
      </section>
    </PayShell>
  );
}
