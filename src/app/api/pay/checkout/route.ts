import { NextResponse } from "next/server";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { cleanText, decodePayLink, isEmail, nowSeconds } from "@/lib/paylink";
import { createCheckout, findPaidPayment, isHyperpayConfigured, widgetScriptUrl, type Billing } from "@/lib/hyperpay";

export const dynamic = "force-dynamic";

/**
 * Guest page → one HyperPay checkout. Verifies the signed link and its expiry, refuses a link that is already paid
 * (Transaction Reports), then POSTs /v1/checkouts and returns the id, the SRI integrity hash and the widget URL.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limited =
    !(await rateLimit("pay-checkout", ip, 8, 600)).success ||
    !(await rateLimit("pay-checkout-hr", ip, 30, 3600)).success;
  if (limited) return NextResponse.json({ error: "too_many" }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const decoded = decodePayLink(String(body.code ?? ""), nowSeconds());
  if (decoded.status === "invalid") return NextResponse.json({ error: "invalid_link" }, { status: 400 });
  if (decoded.status === "expired") return NextResponse.json({ error: "expired" }, { status: 410 });
  const link = decoded.link;
  if (!isHyperpayConfigured(link.hotel)) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const billing: Billing = {
    givenName: cleanText(body.givenName, 48),
    surname: cleanText(body.surname, 48),
    email: cleanText(body.email, 128).toLowerCase(),
    street1: cleanText(body.street1, 100),
    city: cleanText(body.city, 48),
    state: cleanText(body.state, 48),
    postcode: cleanText(body.postcode, 16),
    country: cleanText(body.country, 2).toUpperCase(),
  };
  const missing =
    billing.givenName.length < 1 || billing.surname.length < 1 || !isEmail(billing.email) ||
    billing.street1.length < 2 || billing.city.length < 2 || billing.state.length < 2 ||
    !/^[A-Za-z0-9 \-]{3,16}$/.test(billing.postcode) || !/^[A-Z]{2}$/.test(billing.country);
  if (missing) return NextResponse.json({ error: "billing" }, { status: 400 });

  const paid = await findPaidPayment(link);
  if (paid) return NextResponse.json({ status: "paid" });

  try {
    const checkout = await createCheckout(link, billing);
    if (!checkout.ok) {
      console.error("[pay] checkout refused", checkout.code, checkout.description);
      return NextResponse.json({ error: "gateway" }, { status: 502 });
    }
    return NextResponse.json({
      checkoutId: checkout.id,
      integrity: checkout.integrity,
      scriptUrl: widgetScriptUrl(checkout.id),
    });
  } catch (error) {
    console.error("[pay] checkout failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "gateway" }, { status: 502 });
  }
}
