import { NextResponse } from "next/server";
import { decryptWebhook, webhookKeyConfigured, webhookPaymentStatus } from "@/lib/hyperpay";
import { sendPaymentAlert, toPaymentAlert } from "@/lib/payment-alert";

export const dynamic = "force-dynamic";

/**
 * HyperPay webhook (configured by HyperPay with this URL + an encryption key → env HYPERPAY_WEBHOOK_KEY).
 * Body: hex AES-256-GCM ciphertext; headers X-Initialization-Vector / X-Authentication-Tag. Anything that does not
 * decrypt with our key is ignored. Successful payments become a staff alert (the bot drops repeats).
 * Before the key is saved, every notification is acknowledged and ignored, so HyperPay's setup test passes.
 */
export async function POST(request: Request) {
  const body = (await request.text()).trim();
  if (body.length > 200_000) return new NextResponse(null, { status: 413 });
  if (!webhookKeyConfigured()) return NextResponse.json({ ok: true, processed: false });
  const notification = decryptWebhook(
    body,
    request.headers.get("x-initialization-vector") ?? "",
    request.headers.get("x-authentication-tag") ?? "",
  );
  if (!notification) return new NextResponse(null, { status: 401 });

  const status = webhookPaymentStatus(notification);
  if (status && (status.outcome === "paid" || status.outcome === "review")) {
    const payload = notification.payload as Record<string, unknown>;
    const customer = (payload.customer ?? {}) as Record<string, unknown>;
    const name = [customer.givenName, customer.surname].filter((v) => typeof v === "string" && v).join(" ");
    const alert = toPaymentAlert(status, { name, email: String(customer.email ?? "") }, "webhook");
    if (alert) await sendPaymentAlert(alert);
  }
  // Always 200 for an authentic notification, so HyperPay does not keep retrying it.
  return NextResponse.json({ ok: true });
}

/** A browser visit (or a reachability check) gets a short status instead of 405. */
export function GET() {
  return NextResponse.json({
    ok: true,
    service: "Swiss Blue HyperPay webhook",
    method: "POST",
    keyConfigured: webhookKeyConfigured(),
  });
}
