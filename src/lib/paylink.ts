/**
 * Signed guest payment links: https://swissblue.sa/pay/<code>.
 *
 * Stateless: the code itself carries the hotel, booking number, amount, guest name/email, language,
 * expiry and a random link id, signed with HMAC-SHA256 (env PAYLINK_SECRET). Nothing is stored; a link
 * cannot be edited by the guest (the signature breaks) and stops working at its expiry.
 *
 * HyperPay merchantTransactionId = "<hotel>-<booking>-<link id>", so a payment can always be traced back
 * to the PMS booking (eZee/Yanolja) from the HyperPay portal, the webhook and the staff alert.
 *
 * Alsamer is closed permanently (owner, 4 Nov 2026) and is never offered.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type PayHotel = "heraa" | "alzahraa" | "vinas" | "tulip";
export type PayLang = "ar" | "en";

export const PAY_HOTELS: Record<PayHotel, { ar: string; en: string; city: { ar: string; en: string } }> = {
  heraa: { ar: "فندق سويس بلو حراء", en: "Swiss Blue Heraa Hotel", city: { ar: "جدة", en: "Jeddah" } },
  alzahraa: { ar: "سويس بلو الزهراء", en: "Swiss Blue Alzahraa", city: { ar: "جدة", en: "Jeddah" } },
  vinas: { ar: "ڤيناس من سويس بلو", en: "Vinas by Swiss Blue", city: { ar: "الرياض", en: "Riyadh" } },
  tulip: { ar: "توليب من سويس بلو", en: "Tulip by Swiss Blue", city: { ar: "الرياض", en: "Riyadh" } },
};

export function isPayHotel(value: unknown): value is PayHotel {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PAY_HOTELS, value);
}

export type PayLink = {
  hotel: PayHotel;
  /** PMS booking / reservation number. */
  booking: string;
  /** SAR, always written with two decimals ("1250.00"). */
  amount: string;
  guestName: string;
  email: string;
  lang: PayLang;
  /** Unix seconds. */
  expiresAt: number;
  /** Random id, unique per link. */
  linkId: string;
};

export const BOOKING_RE = /^[A-Za-z0-9]{1,20}$/;
export const LINK_ID_RE = /^[a-z0-9]{8}$/;
/** Up to SAR 9,999,999.99. */
const AMOUNT_RE = /^\d{1,7}(?:\.\d{1,2})?$/;
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[A-Za-z]{2,}$/;
export const MAX_LINK_HOURS = 24 * 7;
export const DEFAULT_LINK_HOURS = 48;

function secret(): Buffer | null {
  const value = process.env.PAYLINK_SECRET?.trim();
  return value && value.length >= 32 ? Buffer.from(value, "utf8") : null;
}

export function isPayLinkConfigured(): boolean {
  return secret() !== null;
}

function sign(payload: string, key: Buffer): string {
  // 128-bit tag is plenty for a link that lives at most a week.
  return createHmac("sha256", key).update(`paylink.v1.${payload}`).digest().subarray(0, 16).toString("base64url");
}

/** Normalises "1,250" / "1250.5" to "1250.00"; null when not a positive amount. */
export function normaliseAmount(raw: unknown): string | null {
  const s = String(raw ?? "").replace(/[,\s]/g, "");
  if (!AMOUNT_RE.test(s)) return null;
  const value = Number(s);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value.toFixed(2);
}

export function cleanText(raw: unknown, max: number): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function isEmail(value: string): boolean {
  return EMAIL_RE.test(value);
}

export type NewLinkInput = {
  hotel: unknown;
  booking: unknown;
  amount: unknown;
  guestName: unknown;
  email: unknown;
  lang: unknown;
  hours?: unknown;
};

export function validateNewLink(input: NewLinkInput, nowSeconds: number):
  | { ok: true; link: PayLink }
  | { ok: false; error: string } {
  if (!isPayHotel(input.hotel)) return { ok: false, error: "Choose a hotel." };
  const booking = cleanText(input.booking, 20).replace(/\s/g, "");
  if (!BOOKING_RE.test(booking)) return { ok: false, error: "Booking number: letters and digits only (max 20)." };
  const amount = normaliseAmount(input.amount);
  if (!amount) return { ok: false, error: "Amount must be a positive number in SAR." };
  const guestName = cleanText(input.guestName, 80);
  if (guestName.length < 2) return { ok: false, error: "Enter the guest's name." };
  const email = cleanText(input.email, 254).toLowerCase();
  if (!isEmail(email)) return { ok: false, error: "Enter a valid guest email." };
  const lang: PayLang = input.lang === "en" ? "en" : "ar";
  const hoursRaw = Number(input.hours ?? DEFAULT_LINK_HOURS);
  const hours = Number.isFinite(hoursRaw) ? Math.min(Math.max(Math.round(hoursRaw), 1), MAX_LINK_HOURS) : DEFAULT_LINK_HOURS;
  const linkId = randomBytes(8)
    .toString("base64url")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .padEnd(8, "0")
    .slice(0, 8);
  return {
    ok: true,
    link: { hotel: input.hotel, booking, amount, guestName, email, lang, expiresAt: nowSeconds + hours * 3600, linkId },
  };
}

/** Compact positional payload keeps the URL short enough for WhatsApp and SMS. */
export function encodePayLink(link: PayLink): string {
  const key = secret();
  if (!key) throw new Error("PAYLINK_SECRET is not set (32+ characters).");
  const payload = Buffer.from(
    JSON.stringify([1, link.hotel, link.booking, link.amount, link.guestName, link.email, link.lang, link.expiresAt, link.linkId]),
    "utf8",
  ).toString("base64url");
  return `${payload}.${sign(payload, key)}`;
}

export type DecodeResult =
  | { status: "ok"; link: PayLink }
  | { status: "expired"; link: PayLink }
  | { status: "invalid" };

export function decodePayLink(code: string, nowSeconds: number): DecodeResult {
  const key = secret();
  if (!key || typeof code !== "string" || code.length > 1200) return { status: "invalid" };
  const dot = code.lastIndexOf(".");
  if (dot <= 0) return { status: "invalid" };
  const payload = code.slice(0, dot);
  const given = Buffer.from(code.slice(dot + 1), "base64url");
  const expected = Buffer.from(sign(payload, key), "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { status: "invalid" };

  let data: unknown;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return { status: "invalid" };
  }
  if (!Array.isArray(data) || data[0] !== 1 || data.length !== 9) return { status: "invalid" };
  const [, hotel, booking, amount, guestName, email, lang, expiresAt, linkId] = data;
  if (
    !isPayHotel(hotel) ||
    typeof booking !== "string" || !BOOKING_RE.test(booking) ||
    typeof amount !== "string" || normaliseAmount(amount) !== amount ||
    typeof guestName !== "string" ||
    typeof email !== "string" ||
    (lang !== "ar" && lang !== "en") ||
    typeof expiresAt !== "number" ||
    typeof linkId !== "string" || !LINK_ID_RE.test(linkId)
  ) {
    return { status: "invalid" };
  }
  const link: PayLink = { hotel, booking, amount, guestName, email, lang, expiresAt, linkId };
  return expiresAt < nowSeconds ? { status: "expired", link } : { status: "ok", link };
}

export function merchantTransactionId(link: Pick<PayLink, "hotel" | "booking" | "linkId">): string {
  return `${link.hotel}-${link.booking}-${link.linkId}`;
}

/** Reads "<hotel>-<booking>-<link id>" back (webhook, alerts). */
export function parseMerchantTransactionId(value: unknown): { hotel: PayHotel; booking: string; linkId: string } | null {
  if (typeof value !== "string") return null;
  const match = /^([a-z]+)-([A-Za-z0-9]{1,20})-([a-z0-9]{8})$/.exec(value);
  if (!match || !isPayHotel(match[1])) return null;
  return { hotel: match[1], booking: match[2], linkId: match[3] };
}

export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}
