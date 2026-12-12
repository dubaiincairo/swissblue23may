/**
 * HyperPay COPYandPAY (OPPWA) — server-side calls only. Never import from a client component.
 *
 * Env (Vercel; values never in git):
 *   HYPERPAY_BASE_URL       https://eu-test.oppwa.com (test, default) | production host given by HyperPay at go-live
 *   HYPERPAY_ACCESS_TOKEN   Bearer token (test token from HyperPay's email of 9 Dec 2026; live token arrives separately)
 *   HYPERPAY_ENTITY_ID      entity for VISA / MASTER / MADA (test: one entity for all three)
 *   HYPERPAY_ENTITY_<HOTEL> optional per-hotel entity (HERAA, ALZAHRAA, VINAS, TULIP) once each hotel has its own MID
 *   HYPERPAY_WEBHOOK_KEY    hex key for decrypting webhook notifications (AES-256-GCM)
 *
 * Flow: (1) POST /v1/checkouts server-to-server → checkout id + integrity hash; (2) the guest page loads
 * paymentWidgets.js with that id (SRI integrity, crossorigin anonymous); (3) HyperPay sends the guest back to
 * shopperResultUrl?id=…&resourcePath=… and we GET /v1/checkouts/{id}/payment (max 2 status calls per minute per
 * checkout; a checkout id is valid for 30 minutes).
 */
import { createDecipheriv } from "node:crypto";
import type { PayHotel, PayLink } from "@/lib/paylink";
import { merchantTransactionId } from "@/lib/paylink";

const DEFAULT_BASE = "https://eu-test.oppwa.com";

/** Successful payment (HyperPay result-code groups). */
const PAID_RE = /^(000\.000\.|000\.100\.1|000\.[36]|000\.400\.[1][12]0)/;
/** Processed, but HyperPay asks for a manual review before treating it as paid. */
const REVIEW_RE = /^(000\.400\.0[^3]|000\.400\.100)/;
/** Still pending (e.g. 3-D Secure not finished). */
const PENDING_RE = /^(000\.200)/;
/** Checkout created. */
const CHECKOUT_OK = "000.200.100";

export const CHECKOUT_ID_RE = /^[A-Za-z0-9.\-]{8,80}$/;

export type PaymentOutcome = "paid" | "review" | "pending" | "failed";

export function classifyResult(code: unknown): PaymentOutcome {
  const c = typeof code === "string" ? code : "";
  if (PAID_RE.test(c)) return "paid";
  if (REVIEW_RE.test(c)) return "review";
  if (PENDING_RE.test(c)) return "pending";
  return "failed";
}

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function hyperpayBase(): string {
  return (env("HYPERPAY_BASE_URL") || DEFAULT_BASE).replace(/\/+$/, "");
}

/** The test server needs testMode=EXTERNAL and the 3-D Secure 2 simulator flag. */
export function isTestServer(): boolean {
  return /test/i.test(new URL(hyperpayBase()).hostname);
}

export function entityFor(hotel: PayHotel): string {
  return env(`HYPERPAY_ENTITY_${hotel.toUpperCase()}`) || env("HYPERPAY_ENTITY_ID");
}

export function isHyperpayConfigured(hotel: PayHotel): boolean {
  return Boolean(env("HYPERPAY_ACCESS_TOKEN") && entityFor(hotel));
}

async function call(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(`${hyperpayBase()}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${env("HYPERPAY_ACCESS_TOKEN")}`, ...(init.headers ?? {}) },
      signal: controller.signal,
      cache: "no-store",
    });
    // OPPWA answers JSON with a result object even on 4xx; keep it for the result code.
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ...data, httpStatus: res.status };
  } finally {
    clearTimeout(timer);
  }
}

function resultOf(data: Record<string, unknown>): { code: string; description: string } {
  const r = (data.result ?? {}) as Record<string, unknown>;
  return { code: String(r.code ?? ""), description: String(r.description ?? "") };
}

export type Billing = {
  givenName: string;
  surname: string;
  email: string;
  street1: string;
  city: string;
  state: string;
  postcode: string;
  /** ISO 3166-1 alpha-2. */
  country: string;
};

export async function createCheckout(
  link: PayLink,
  billing: Billing,
): Promise<{ ok: true; id: string; integrity: string } | { ok: false; code: string; description: string }> {
  const body = new URLSearchParams({
    entityId: entityFor(link.hotel),
    amount: link.amount,
    currency: "SAR",
    paymentType: "DB",
    merchantTransactionId: merchantTransactionId(link),
    "customer.email": billing.email,
    "customer.givenName": billing.givenName,
    "customer.surname": billing.surname,
    "billing.street1": billing.street1,
    "billing.city": billing.city,
    "billing.state": billing.state,
    "billing.country": billing.country,
    "billing.postcode": billing.postcode,
    integrity: "true",
  });
  if (isTestServer()) {
    body.set("testMode", "EXTERNAL");
    body.set("customParameters[3DS2_enrolled]", "true");
  }
  const data = await call("/v1/checkouts", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const result = resultOf(data);
  const id = typeof data.id === "string" ? data.id : "";
  const integrity = typeof data.integrity === "string" ? data.integrity : "";
  if (result.code !== CHECKOUT_OK || !CHECKOUT_ID_RE.test(id) || !integrity) {
    return { ok: false, code: result.code || `http ${String(data.httpStatus)}`, description: result.description };
  }
  return { ok: true, id, integrity };
}

export function widgetScriptUrl(checkoutId: string): string {
  return `${hyperpayBase()}/v1/paymentWidgets.js?checkoutId=${encodeURIComponent(checkoutId)}`;
}

export type PaymentStatus = {
  outcome: PaymentOutcome;
  code: string;
  description: string;
  /** HyperPay payment id (refunds, portal search). */
  paymentId: string;
  amount: string;
  currency: string;
  merchantTransactionId: string;
  brand: string;
  last4: string;
  timestamp: string;
};

function toStatus(data: Record<string, unknown>): PaymentStatus {
  const result = resultOf(data);
  const card = (data.card ?? {}) as Record<string, unknown>;
  return {
    outcome: classifyResult(result.code),
    code: result.code,
    description: result.description,
    paymentId: String(data.id ?? ""),
    amount: String(data.amount ?? ""),
    currency: String(data.currency ?? ""),
    merchantTransactionId: String(data.merchantTransactionId ?? ""),
    brand: String(data.paymentBrand ?? ""),
    last4: String(card.last4Digits ?? ""),
    timestamp: String(data.timestamp ?? ""),
  };
}

/** Step 3: payment status for a checkout. The id comes from the redirect, so it is validated, never trusted. */
export async function getPaymentStatus(checkoutId: string, hotel: PayHotel): Promise<PaymentStatus> {
  if (!CHECKOUT_ID_RE.test(checkoutId)) throw new Error("bad checkout id");
  const data = await call(
    `/v1/checkouts/${encodeURIComponent(checkoutId)}/payment?entityId=${encodeURIComponent(entityFor(hotel))}`,
  );
  return toStatus(data);
}

/**
 * Transaction Reports: was this link already paid? Stops a guest paying twice from the same link.
 * Best effort: if reporting is not enabled on the account the call fails and the payment goes ahead.
 */
export async function findPaidPayment(link: PayLink): Promise<PaymentStatus | null> {
  try {
    const data = await call(
      `/v3/query?entityId=${encodeURIComponent(entityFor(link.hotel))}&merchantTransactionId=${encodeURIComponent(merchantTransactionId(link))}`,
    );
    const list = Array.isArray(data.payments) ? (data.payments as Record<string, unknown>[]) : data.id ? [data] : [];
    for (const item of list) {
      const status = toStatus(item);
      if ((status.outcome === "paid" || status.outcome === "review") && ["DB", "PA", "CP"].includes(String(item.paymentType ?? "DB"))) {
        return status;
      }
    }
  } catch (error) {
    console.warn("[hyperpay] transaction query failed", error instanceof Error ? error.message : error);
  }
  return null;
}

/** True once HyperPay's webhook decryption key is saved in the environment (64 hex characters). */
export function webhookKeyConfigured(): boolean {
  return /^[0-9a-fA-F]{64}$/.test(env("HYPERPAY_WEBHOOK_KEY"));
}

/**
 * Webhook notifications are AES-256-GCM encrypted: body = hex ciphertext, headers X-Initialization-Vector and
 * X-Authentication-Tag = hex. Returns the parsed JSON, or null when the key is missing or the data is not authentic.
 */
export function decryptWebhook(bodyHex: string, ivHex: string, tagHex: string): Record<string, unknown> | null {
  const keyHex = env("HYPERPAY_WEBHOOK_KEY");
  if (!/^[0-9a-fA-F]{64}$/.test(keyHex)) return null;
  if (!/^[0-9a-fA-F]+$/.test(bodyHex) || !/^[0-9a-fA-F]{24,32}$/.test(ivHex) || !/^[0-9a-fA-F]{32}$/.test(tagHex)) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const plain = Buffer.concat([decipher.update(Buffer.from(bodyHex, "hex")), decipher.final()]).toString("utf8");
    return JSON.parse(plain) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Payload of a decrypted PAYMENT notification, in the same shape as a status call. */
export function webhookPaymentStatus(notification: Record<string, unknown>): PaymentStatus | null {
  if (notification.type !== "PAYMENT" || typeof notification.payload !== "object" || !notification.payload) return null;
  return toStatus(notification.payload as Record<string, unknown>);
}
