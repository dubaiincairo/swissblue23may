import Anthropic from "@anthropic-ai/sdk";
import { after, NextResponse } from "next/server";
import {
  aiContext,
  aiCoreFacts,
  aiInstructions,
  cleanVisitorName,
  coreFacts,
  fastWebsiteAnswer,
  knowledgePassages,
  replyLocale,
  type ChatLocale,
  type ChatTurn,
  unsupportedAnswer,
  websiteContext,
} from "@/lib/ai-chat";
import { loadChatKnowledgeTexts } from "@/lib/chat-knowledge";
import { cleanChatId, mirrorSiteChat } from "@/lib/site-chat-mirror";
import { getEditableContent } from "@/lib/editable-content";
import { durableRateLimit, getClientIp, hasDurableRateLimitStore } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_CHARS = 800;
const MAX_HISTORY_TURNS = 8;
const MAX_HISTORY_TURN_CHARS = 800;
// Claude Opus 5.5 always thinks before it answers, and thinking counts toward
// max_tokens, so this is a safety ceiling, not the reply length. The prompt
// keeps replies under about 90 words.
const MAX_OUTPUT_TOKENS = 4_000;
const REQUEST_TIMEOUT_MS = 25_000;
// Sonnet: as accurate as Opus on the 31-message chat test, faster, and half the price.
const DEFAULT_MODEL = "claude-sonnet-5-5";
// On a safety-classifier decline, the API retries on a suitable model inside the same call.
// Only some models offer this (Claude Haiku 5.5 does not), so it is sent only to those.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";
const FALLBACK_MODELS = /^claude-(?:opus-5|sonnet-5-5|fable-5)/;
const DAY_SECONDS = 24 * 60 * 60;
const MONTH_SECONDS = 30 * DAY_SECONDS;

const ADVANCED_CONVERSATION_TERMS = [
  "complaint", "complain", "disappointed", "unacceptable", "angry", "upset", "frustrated", "refund",
  "manager", "supervisor", "human", "agent", "compare", "recommend", "best option", "special occasion",
  "anniversary", "group", "corporate", "contract", "proposal", "negotiate", "discount", "cancel",
  "شكوى", "اشتكي", "محبط", "غير مقبول", "غاضب", "منزعج", "استرداد", "مدير", "مشرف", "موظف",
  "انسان", "قارن", "مقارنه", "مقارنة", "رشح", "اقترح", "افضل", "أفضل", "مناسبه", "مناسبة",
  "ذكرى", "مجموعه", "مجموعة", "شركات", "عقد", "عرض", "تفاوض", "خصم", "الغاء", "إلغاء",
];

const FOLLOW_UP_TERMS = [
  "it", "that", "this", "there", "them", "those", "what about", "and the", "also", "which one",
  "more", "why", "how about", "هو", "هي", "هذا", "هذه", "هناك", "عنها", "عنه", "ايضا", "أيضا",
  "كمان", "طيب", "وماذا", "ماذا عن", "اي واحد", "أي واحد", "ليه", "لماذا",
];

type ChatComplexity = "routine" | "advanced";
type ChatEffort = "low" | "medium";

function asPositiveInt(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** New CHAT_* names, falling back to the OPENAI_CHAT_* names already set on Vercel. */
function limitSetting(name: string, fallback: number) {
  return asPositiveInt(process.env[`CHAT_${name}`] ?? process.env[`OPENAI_CHAT_${name}`], fallback);
}

function localized(locale: ChatLocale, english: string, arabic: string) {
  return locale === "ar" ? arabic : english;
}

function normalizeIntent(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

function containsAnyNormalized(value: string, terms: string[]) {
  const normalized = normalizeIntent(value);
  return terms.some((term) => normalized.includes(normalizeIntent(term)));
}

function conversationQuery(message: string, history: ChatTurn[], pagePath: string) {
  const recentUserMessages = history
    .filter((turn) => turn.role === "user")
    .slice(-3)
    .map((turn) => turn.content);
  const pageTerms = pagePath.replace(/[\/_-]+/g, " ").trim();
  return [...recentUserMessages, message, pageTerms].filter(Boolean).join(" ");
}

function conversationComplexity(message: string, history: ChatTurn[]): ChatComplexity {
  const normalized = normalizeIntent(message);
  const looksLikeFollowUp = history.length > 0 && (
    message.length < 36 ||
    containsAnyNormalized(message, FOLLOW_UP_TERMS)
  );
  const complexMessage = containsAnyNormalized(message, ADVANCED_CONVERSATION_TERMS) || /[?!]{2,}/.test(message);
  const complexHistory = history.slice(-4).some((turn) => containsAnyNormalized(turn.content, ADVANCED_CONVERSATION_TERMS));
  return complexMessage || complexHistory || looksLikeFollowUp || normalized.split(/\s+/).length > 28
    ? "advanced"
    : "routine";
}

function cleanHistory(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];

  return value
    .slice(-MAX_HISTORY_TURNS)
    .flatMap((turn): ChatTurn[] => {
      if (!isRecord(turn) || (turn.role !== "assistant" && turn.role !== "user") || typeof turn.content !== "string") {
        return [];
      }
      const content = turn.content.replace(/\s+/g, " ").trim().slice(0, MAX_HISTORY_TURN_CHARS);
      return content.length >= 2 ? [{ role: turn.role, content }] : [];
    });
}

function inputMessages(history: ChatTurn[], message: string): Anthropic.Beta.BetaMessageParam[] {
  // Claude's conversation must open with the visitor. The widget's history
  // starts with Sarah's greeting, so leading assistant turns are dropped.
  const firstUser = history.findIndex((turn) => turn.role === "user");
  const turns = firstUser === -1 ? [] : history.slice(firstUser);
  return [
    ...turns.map((turn) => ({ role: turn.role, content: turn.content })),
    { role: "user" as const, content: message },
  ];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function plainTextAnswer(answer: string) {
  return new Response(answer, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

let cachedClient: Anthropic | null = null;
function claudeClient() {
  // The SDK reads ANTHROPIC_API_KEY. One quick retry, inside the visitor's wait.
  cachedClient ??= new Anthropic({ timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 });
  return cachedClient;
}

function chatRequest({
  message,
  history,
  locale,
  facts,
  context,
  pagePath,
  visitorName,
  effort,
}: {
  message: string;
  history: ChatTurn[];
  locale: ChatLocale;
  facts: string;
  context: string;
  pagePath: string;
  visitorName: string;
  effort: ChatEffort;
}) {
  const model = process.env.CLAUDE_CHAT_MODEL?.trim() || DEFAULT_MODEL;
  return {
    model,
    max_tokens: MAX_OUTPUT_TOKENS,
    // Stable instructions and core facts first, cached together; the per-question
    // website text after the cache breakpoint.
    system: [
      { type: "text" as const, text: aiInstructions(locale) },
      { type: "text" as const, text: aiCoreFacts(facts), cache_control: { type: "ephemeral" as const } },
      { type: "text" as const, text: aiContext(context, pagePath, visitorName) },
    ],
    messages: inputMessages(history, message),
    output_config: { effort },
    ...(FALLBACK_MODELS.test(model) ? { betas: [FALLBACK_BETA], fallbacks: "default" as const } : {}),
  };
}

/** Log the failure (status and request id only, never the conversation) and map it to an HTTP status. */
function failureStatus(error: unknown) {
  if (error instanceof Anthropic.APIError) {
    console.error("[ai-chat] Claude API error", {
      status: error.status,
      type: error.type,
      requestId: error.requestID,
      message: error.message,
    });
    if (error instanceof Anthropic.RateLimitError) return 429;
    if (error instanceof Anthropic.APIConnectionError) return 503;
    return 502;
  }
  console.error("[ai-chat] unexpected error", error instanceof Error ? error.message : error);
  return 503;
}

function failureResponse(locale: ChatLocale, status: number) {
  const error = status === 429
    ? localized(locale, "The assistant is busy right now. Please try again shortly.", "سارة مشغولة شوي الحين، جرب بعد لحظات.")
    : localized(locale, "The assistant is temporarily unavailable. Please try again shortly.", "سارة مو متاحة الحين، جرب بعد شوي.");
  return NextResponse.json({ error }, { status });
}

function finalText(message: Anthropic.Beta.BetaMessage) {
  if (message.stop_reason === "refusal") return "";
  return message.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("")
    .trim();
}

async function answerOnce(params: ReturnType<typeof chatRequest>) {
  const message = await claudeClient().beta.messages.create(params);
  return finalText(message);
}

/**
 * Streams only the reply text, as plain text, which is what the widget reads.
 * The first piece of text is awaited before the response starts, so an API
 * error still returns a proper HTTP status and message to the widget.
 */
async function answerStream(params: ReturnType<typeof chatRequest>, locale: ChatLocale) {
  const stream = claudeClient().beta.messages.stream(params);
  const events = stream[Symbol.asyncIterator]();

  async function nextText(): Promise<string | null> {
    while (true) {
      const { done, value } = await events.next();
      if (done) return null;
      if (value.type === "content_block_delta" && value.delta.type === "text_delta" && value.delta.text) {
        return value.delta.text;
      }
    }
  }

  const first = await nextText();
  if (first === null) {
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      console.warn("[ai-chat] Claude declined", { category: message.stop_details?.category ?? null });
    }
    return plainTextAnswer(unsupportedAnswer(locale));
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(first));
    },
    async pull(controller) {
      try {
        const text = await nextText();
        if (text === null) {
          controller.close();
          return;
        }
        controller.enqueue(encoder.encode(text));
      } catch (error) {
        failureStatus(error);
        controller.error(error);
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function allowRequest(request: Request) {
  const ip = getClientIp(request);
  const checks = [
    ["ai-chat-ip-minute", ip, limitSetting("IP_PER_MINUTE", 3), 60],
    ["ai-chat-ip-day", ip, limitSetting("IP_PER_DAY", 20), DAY_SECONDS],
    ["ai-chat-site-minute", "all", limitSetting("SITE_PER_MINUTE", 20), 60],
    ["ai-chat-site-day", "all", limitSetting("DAILY_LIMIT", 400), DAY_SECONDS],
    ["ai-chat-site-month", "all", limitSetting("MONTHLY_LIMIT", 6_000), MONTH_SECONDS],
  ] as const;

  // Short-circuit in order: a visitor who has already hit a personal limit
  // cannot consume a shared site allowance with further attempts.
  for (const [name, subject, limit, windowSec] of checks) {
    const check = await durableRateLimit(name, subject, limit, windowSec);
    if (check === null) return { allowed: false, status: 503 };
    if (!check.success) return { allowed: false, status: 429 };
  }

  return { allowed: true, status: 200 };
}

async function handle(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!isRecord(parsed)) throw new Error("Invalid body");
    body = parsed;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const locale: ChatLocale = body.locale === "ar" ? "ar" : "en";
  if (
    process.env.AI_CHAT_ENABLED !== "true" ||
    !process.env.ANTHROPIC_API_KEY ||
    !hasDurableRateLimitStore()
  ) {
    return NextResponse.json(
      { error: localized(locale, "The assistant is not available.", "سارة مو متاحة الحين.") },
      { status: 503 },
    );
  }

  const message = typeof body.message === "string" ? body.message.replace(/\s+/g, " ").trim() : "";
  if (message.length < 2 || message.length > MAX_MESSAGE_CHARS) {
    return NextResponse.json(
      { error: localized(locale, "Please enter a message up to 800 characters.", "فضلاً خل رسالتك أقل من 800 حرف.") },
      { status: 400 },
    );
  }

  const history = cleanHistory(body.history);
  const pagePath = typeof body.pagePath === "string" && body.pagePath.startsWith("/")
    ? body.pagePath.replace(/[^a-zA-Z0-9/_-]/g, "").slice(0, 180)
    : "";
  const wantsStream = body.stream === true;
  const query = conversationQuery(message, history, pagePath);
  // Answer in the visitor's language, even on the other language's page.
  const chatLocale = replyLocale(message, locale);

  // The chat must keep answering during a CMS outage: fall back to the bundled content.
  const content = await getEditableContent().catch(() => getEditableContent({ fallback: true }));
  const priorUserContext = history.filter((turn) => turn.role === "user").slice(-3).map((turn) => turn.content).join(" ");
  const fastAnswer = fastWebsiteAnswer(content, chatLocale, message, priorUserContext);
  if (fastAnswer) {
    return wantsStream ? plainTextAnswer(fastAnswer) : NextResponse.json({ answer: fastAnswer });
  }

  const allowance = await allowRequest(request);
  if (!allowance.allowed) {
    const error = allowance.status === 429
      ? localized(locale, "The assistant has reached its current limit. Please try again later.", "وصلنا الحد المتاح للمحادثة الحين، جرب بعدين أو كلمنا على 920019474.")
      : localized(locale, "The assistant is temporarily unavailable. Please try again shortly.", "سارة مو متاحة الحين، جرب بعد شوي.");
    return NextResponse.json({ error }, { status: allowance.status });
  }

  // The admin knowledge base (links and PDFs) shares the website text's budget.
  // If Sanity cannot be read, the chat still answers from the website text.
  const knowledge = await loadChatKnowledgeTexts().catch((error: unknown) => {
    console.error("[ai-chat] knowledge base unavailable", error instanceof Error ? error.message : error);
    return [];
  });
  const websiteKnowledge = websiteContext(content, chatLocale, query, knowledgePassages(knowledge));
  if (!websiteKnowledge.hasRelevantSource) {
    const answer = unsupportedAnswer(chatLocale);
    return wantsStream ? plainTextAnswer(answer) : NextResponse.json({ answer });
  }

  const complexity = conversationComplexity(message, history);
  const params = chatRequest({
    message,
    history,
    locale: chatLocale,
    facts: coreFacts(content, chatLocale),
    context: websiteKnowledge.context,
    pagePath,
    visitorName: cleanVisitorName(body.visitorName),
    // Routine questions think briefly; complaints, comparisons and follow-ups get a little more.
    effort: complexity === "advanced" ? "medium" : "low",
  });

  try {
    if (wantsStream) return await answerStream(params, chatLocale);
    const answer = await answerOnce(params);
    return NextResponse.json({ answer: answer || unsupportedAnswer(chatLocale) });
  } catch (error) {
    return failureResponse(locale, failureStatus(error));
  }
}

/**
 * Answers the visitor (handle), then copies the visitor's message and Sarah's answer into the chat system
 * (Chatwoot inbox "دردشة الموقع (سارة)", src/lib/site-chat-mirror.ts) after the response, without slowing the chat.
 */
export async function POST(request: Request) {
  const copy = request.clone();
  const response = await handle(request);
  if (response.status !== 200) return response;

  const sent = await copy.json().catch(() => null) as Record<string, unknown> | null;
  const chatId = cleanChatId(sent?.chatId);
  if (!sent || !chatId) return response;
  const base = {
    event: "turn" as const,
    chatId,
    name: cleanVisitorName(sent.visitorName),
    phone: typeof sent.visitorPhone === "string" ? sent.visitorPhone.replace(/[^\d+]/g, "").slice(0, 20) : "",
    locale: sent.locale === "ar" ? "ar" : "en",
    pagePath: typeof sent.pagePath === "string" && sent.pagePath.startsWith("/") ? sent.pagePath.replace(/[^a-zA-Z0-9/_-]/g, "").slice(0, 180) : "",
    message: typeof sent.message === "string" ? sent.message.replace(/\s+/g, " ").trim().slice(0, MAX_MESSAGE_CHARS) : "",
  };

  if ((response.headers.get("Content-Type") || "").startsWith("text/plain") && response.body) {
    const [toVisitor, toCopy] = response.body.tee();
    after(async () => {
      const answer = await new Response(toCopy).text().catch(() => "");
      await mirrorSiteChat({ ...base, answer });
    });
    return new Response(toVisitor, { status: response.status, headers: response.headers });
  }
  const data = await response.clone().json().catch(() => null) as { answer?: unknown } | null;
  after(() => mirrorSiteChat({ ...base, answer: typeof data?.answer === "string" ? data.answer : "" }));
  return response;
}
