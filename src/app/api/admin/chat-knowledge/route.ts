import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { load } from "cheerio";
import {
  isChatKnowledgeConfigured,
  listChatKnowledgeSources,
  MAX_SOURCE_TEXT_CHARS,
  removeChatKnowledgeSource,
  saveChatKnowledgeSource,
  type ChatKnowledgeSource,
} from "@/lib/chat-knowledge";
import { extractPdfText } from "@/lib/pdf-text";
import { getFreshAdminSession, sessionHas } from "@/lib/admin-session";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Claude reads a long PDF in a few minutes; links and short PDFs finish in seconds.
export const maxDuration = 300;

// Vercel refuses request bodies over 4.5 MB before they reach this route.
const MAX_PDF_BYTES = 4 * 1024 * 1024;
const MIN_TEXT_CHARS = 80;
const MAX_WEB_BYTES = 2 * 1024 * 1024;
const MAX_SOURCE_COUNT = 50;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function requireKnowledgeSession() {
  const session = await getFreshAdminSession();
  return session && sessionHas(session, "content-any") ? session : null;
}

function isPrivateIp(address: string) {
  const normalized = address.replace(/^::ffff:/, "");
  if (isIP(normalized) === 4) {
    const [a, b] = normalized.split(".").map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  const lower = normalized.toLowerCase();
  return lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb");
}

async function assertPublicUrl(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Use an HTTP or HTTPS link.");
  }
  if (url.username || url.password) throw new Error("Links with embedded credentials are not allowed.");
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((entry) => isPrivateIp(entry.address))) {
    throw new Error("This link is not publicly reachable.");
  }
}

async function fetchPublicSource(input: string) {
  let current = new URL(input);
  for (let redirect = 0; redirect < 4; redirect += 1) {
    await assertPublicUrl(current);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    let response: Response;
    try {
      response = await fetch(current, {
        headers: { "User-Agent": "SwissBlueKnowledgeBot/1.0" },
        redirect: "manual",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("The source redirected without a destination.");
      current = new URL(location, current);
      continue;
    }
    if (!response.ok) throw new Error(`The source returned HTTP ${response.status}.`);

    const length = Number.parseInt(response.headers.get("content-length") ?? "0", 10);
    if (length > MAX_WEB_BYTES) throw new Error("The source is too large. Maximum size is 2 MB.");
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > MAX_WEB_BYTES) throw new Error("The source is too large. Maximum size is 2 MB.");
    return { buffer, contentType: response.headers.get("content-type") ?? "", url: current };
  }
  throw new Error("The source redirected too many times.");
}

function cleanStoredText(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n\s*\n\s*(\n\s*)+/g, "\n\n")
    .trim()
    .slice(0, MAX_SOURCE_TEXT_CHARS);
}

function webPageText(buffer: Buffer, url: URL) {
  const $ = load(buffer.toString("utf8"));
  $("script, style, noscript, template, svg, form, nav, footer").remove();
  const title = $("title").first().text().replace(/\s+/g, " ").trim() || url.hostname;
  const main = $("main, article, [role='main']").first();
  const text = cleanStoredText((main.length ? main.text() : $("body").text()).replace(/\s+/g, " "));
  if (text.length < MIN_TEXT_CHARS) {
    throw new Error("The page does not contain enough readable text. Pages that build their text with JavaScript cannot be read.");
  }
  return { text, title: title.slice(0, 180) };
}

async function pdfText(buffer: Buffer) {
  const { text } = await extractPdfText(buffer);
  const cleaned = cleanStoredText(text);
  if (cleaned.length < MIN_TEXT_CHARS) throw new Error("The PDF does not contain enough readable text.");
  return cleaned;
}

/** Fetches a public link and returns its title and plain text. */
async function linkSource(input: string) {
  const fetched = await fetchPublicSource(input);
  const isPdf = fetched.contentType.toLowerCase().includes("application/pdf") || fetched.url.pathname.toLowerCase().endsWith(".pdf");
  if (isPdf) {
    const titleFromUrl = decodeURIComponent(fetched.url.pathname.split("/").pop() || "").slice(0, 180);
    return { title: titleFromUrl || fetched.url.hostname, text: await pdfText(fetched.buffer), url: fetched.url };
  }
  return { ...webPageText(fetched.buffer, fetched.url), url: fetched.url };
}

function newSource(kind: ChatKnowledgeSource["kind"], title: string, sourceUrl?: string) {
  return {
    id: crypto.randomUUID(),
    kind,
    title,
    ...(sourceUrl ? { sourceUrl } : {}),
    createdAt: new Date().toISOString(),
  };
}

export async function GET() {
  if (!(await requireKnowledgeSession())) return error("Unauthorized", 401);

  const configured = isChatKnowledgeConfigured();
  if (!configured) return NextResponse.json({ configured, sources: [] });
  return NextResponse.json({ configured, sources: await listChatKnowledgeSources() });
}

export async function POST(request: Request) {
  if (!(await requireKnowledgeSession())) return error("Unauthorized", 401);
  if (!(await rateLimit("admin-chat-knowledge-write", getClientIp(request), 20, 600)).success) {
    return error("Too many requests. Please try again shortly.", 429);
  }

  if (!isChatKnowledgeConfigured()) return error("Knowledge base is not configured.", 503);
  const existing = await listChatKnowledgeSources();

  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const replaceId = form.get("replaceId");
      // Uploading a PDF again for an entry from before the move from OpenAI replaces that entry.
      const legacy = typeof replaceId === "string"
        ? existing.find((item) => item.id === replaceId && item.status === "reimport")
        : undefined;
      if (!legacy && existing.length >= MAX_SOURCE_COUNT) {
        return error("The knowledge base has reached its 50-source limit.", 409);
      }
      if (!(file instanceof File)) return error("Choose a PDF file.");
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        return error("Only PDF files are accepted.");
      }
      if (file.size <= 0 || file.size > MAX_PDF_BYTES) return error("PDF files must be 4 MB or smaller.");
      const text = await pdfText(Buffer.from(await file.arrayBuffer()));
      const source = await saveChatKnowledgeSource(newSource("pdf", file.name.slice(0, 180)), text);
      if (legacy) await removeChatKnowledgeSource(legacy.id);
      return NextResponse.json({ source }, { status: 201 });
    }

    const body = (await request.json()) as { url?: unknown; reimportId?: unknown };

    // Re-import a link from before the move from OpenAI, keeping its place in the list.
    if (typeof body.reimportId === "string") {
      const legacy = existing.find((item) => item.id === body.reimportId);
      if (!legacy) return error("Source not found.", 404);
      if (!legacy.sourceUrl) return error("Upload this PDF again to re-import it.");
      const fetched = await linkSource(legacy.sourceUrl);
      const source = await saveChatKnowledgeSource(
        { id: legacy.id, kind: legacy.kind, title: fetched.title, sourceUrl: fetched.url.toString(), createdAt: legacy.createdAt },
        fetched.text,
      );
      return NextResponse.json({ source });
    }

    if (existing.length >= MAX_SOURCE_COUNT) return error("The knowledge base has reached its 50-source limit.", 409);
    const input = typeof body.url === "string" ? body.url.trim() : "";
    if (!input || input.length > 2_000) return error("Enter a valid source link.");
    const fetched = await linkSource(input);
    const source = await saveChatKnowledgeSource(newSource("url", fetched.title, fetched.url.toString()), fetched.text);
    return NextResponse.json({ source }, { status: 201 });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Could not add this source.";
    return error(message, 502);
  }
}

export async function DELETE(request: Request) {
  if (!(await requireKnowledgeSession())) return error("Unauthorized", 401);

  if (!isChatKnowledgeConfigured()) return error("Knowledge base is not configured.", 503);
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) return error("Source id is required.");
  const source = await removeChatKnowledgeSource(id);
  if (!source) return error("Source not found.", 404);
  return NextResponse.json({ removed: true });
}
