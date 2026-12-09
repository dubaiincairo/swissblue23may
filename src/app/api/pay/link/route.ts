import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { encodePayLink, isPayLinkConfigured, nowSeconds, validateNewLink } from "@/lib/paylink";
import { isTestServer } from "@/lib/hyperpay";

export const dynamic = "force-dynamic";

/** Staff link generator (/pay/new). Shared staff key in header x-paylink-key (env PAYLINK_STAFF_KEY). */
function keyOk(given: string | null): boolean {
  const expected = process.env.PAYLINK_STAFF_KEY?.trim() ?? "";
  if (expected.length < 8 || !given) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!(await rateLimit("paylink", ip, 30, 600)).success) {
    return NextResponse.json({ error: "Too many requests. Try again in a few minutes." }, { status: 429 });
  }
  if (!keyOk(request.headers.get("x-paylink-key"))) {
    return NextResponse.json({ error: "Wrong staff key." }, { status: 401 });
  }
  if (!isPayLinkConfigured()) {
    return NextResponse.json({ error: "Payment links are not configured on this site (PAYLINK_SECRET)." }, { status: 500 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const checked = validateNewLink(
    { hotel: body.hotel, booking: body.booking, amount: body.amount, guestName: body.guestName, email: body.email, lang: body.lang, hours: body.hours },
    nowSeconds(),
  );
  if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 });
  // The HyperPay test server only accepts whole amounts (xx.00).
  if (isTestServer() && !checked.link.amount.endsWith(".00")) {
    return NextResponse.json({ error: "Test server: use a whole amount (no halalas)." }, { status: 400 });
  }
  const origin = new URL(request.url).origin;
  const url = `${origin}/pay/${encodePayLink(checked.link)}`;
  return NextResponse.json({ url, link: { ...checked.link }, test: isTestServer() });
}
