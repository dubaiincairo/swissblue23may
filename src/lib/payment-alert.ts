/**
 * Staff alert for a successful payment: a private note in the Chatwoot inbox "SwissBlue WhatsApp (9200)" through the
 * Swiss Blue menu bot (POST /swissblue-bot/payment-alert, label دفع, branch team), plus an email to reservations.
 *
 * Called from both the guest result page and the HyperPay webhook, so the same payment can arrive twice: the bot
 * keeps the HyperPay payment ids it has seen and answers {"duplicate": true} for a repeat; the email is only sent
 * for a new payment.
 *
 * Env: PAYMENT_ALERT_URL (default: FORM_ALERT_URL with form-alert → payment-alert), PAYMENT_ALERT_KEY (default
 * FORM_ALERT_KEY, header x-form-alert-key), PAYMENT_ALERT_EMAIL (default reservations@swissblue.sa).
 */
import { sendEmail } from "@/lib/notify";
import type { PaymentStatus } from "@/lib/hyperpay";
import { isTestServer } from "@/lib/hyperpay";
import { PAY_HOTELS, parseMerchantTransactionId } from "@/lib/paylink";

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

export type PaymentAlert = {
  paymentId: string;
  hotel: string;
  booking: string;
  amount: string;
  currency: string;
  guestName: string;
  email: string;
  brand: string;
  last4: string;
  outcome: string;
  merchantTransactionId: string;
  test: boolean;
  source: "result-page" | "webhook";
};

export function toPaymentAlert(
  status: PaymentStatus,
  guest: { name: string; email: string },
  source: PaymentAlert["source"],
): PaymentAlert | null {
  const ref = parseMerchantTransactionId(status.merchantTransactionId);
  if (!ref || !status.paymentId) return null;
  return {
    paymentId: status.paymentId,
    hotel: ref.hotel,
    booking: ref.booking,
    amount: status.amount,
    currency: status.currency || "SAR",
    guestName: guest.name,
    email: guest.email,
    brand: status.brand,
    last4: status.last4,
    outcome: status.outcome,
    merchantTransactionId: status.merchantTransactionId,
    test: isTestServer(),
    source,
  };
}

/** Returns true when the bot saw this payment for the first time (or the bot is not configured). */
async function postToBot(alert: PaymentAlert): Promise<boolean> {
  const url = env("PAYMENT_ALERT_URL") || env("FORM_ALERT_URL").replace(/form-alert$/, "payment-alert");
  const key = env("PAYMENT_ALERT_KEY") || env("FORM_ALERT_KEY");
  if (!url || !key || !/payment-alert$/.test(url)) {
    console.warn("[payment-alert] bot alert skipped — PAYMENT_ALERT_URL/KEY not set");
    return true;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "x-form-alert-key": key, "Content-Type": "application/json" },
      body: JSON.stringify(alert),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`payment alert ${res.status}`);
    const data = (await res.json().catch(() => ({}))) as { duplicate?: boolean };
    return data.duplicate !== true;
  } finally {
    clearTimeout(timer);
  }
}

function emailHtml(a: PaymentAlert): string {
  const hotel = PAY_HOTELS[a.hotel as keyof typeof PAY_HOTELS];
  const rows: Array<[string, string]> = [
    ["Hotel", hotel ? hotel.en : a.hotel],
    ["Booking", a.booking],
    ["Amount", `${a.currency} ${a.amount}`],
    ["Guest", a.guestName],
    ["Guest email", a.email],
    ["Card", [a.brand, a.last4 ? `•••• ${a.last4}` : ""].filter(Boolean).join(" ")],
    ["Status", a.outcome === "review" ? "Paid — HyperPay asks for a manual review" : "Paid"],
    ["HyperPay payment id", a.paymentId],
    ["Reference", a.merchantTransactionId],
  ];
  const cells = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 14px;color:#64748b;font-size:13px">${escapeHtml(k)}</td><td style="padding:8px 14px;font-size:14px">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
  return `<div style="font-family:Arial,sans-serif;background:#f4f6fb;padding:24px"><table style="max-width:600px;margin:0 auto;background:#fff;border-radius:12px" cellpadding="0" cellspacing="0" width="100%">
<tr><td colspan="2" style="background:#2b6fe8;color:#fff;padding:18px 22px;font-size:18px;font-weight:700">Payment received${a.test ? " (HyperPay TEST server, no real money)" : ""}</td></tr>${cells}
<tr><td colspan="2" style="padding:14px 22px;color:#94a3b8;font-size:12px">Record the payment on the booking in the PMS. Sent automatically by swissblue.sa/pay.</td></tr></table></div>`;
}

export async function sendPaymentAlert(alert: PaymentAlert): Promise<void> {
  let isNew = true;
  try {
    isNew = await postToBot(alert);
  } catch (error) {
    console.error("[payment-alert] bot", error instanceof Error ? error.message : error);
  }
  if (!isNew) return;
  const to = env("PAYMENT_ALERT_EMAIL") || "reservations@swissblue.sa";
  try {
    await sendEmail({
      to,
      subject: `${alert.test ? "[TEST] " : ""}Payment received: ${alert.currency} ${alert.amount} — booking ${alert.booking}`,
      html: emailHtml(alert),
      replyTo: alert.email || undefined,
    });
  } catch (error) {
    console.error("[payment-alert] email", error instanceof Error ? error.message : error);
  }
}
