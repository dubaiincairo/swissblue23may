"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { CONSENT_EVENT, CONSENT_STORAGE_KEY } from "@/lib/consent";
import AiChatLeadForm from "@/components/ai-chat-lead-form";
import { chatSessionId } from "@/lib/chat-session";
import AiChatVisitorForm, { readChatVisitor, type ChatVisitor } from "@/components/ai-chat-visitor-form";
import { detectChatLeadKind, type ChatLeadKind } from "@/lib/chat-leads";
import { trackAnalyticsEvent } from "@/lib/analytics-events";

type ChatMessage = {
  id: number;
  role: "assistant" | "user";
  text: string;
};

type ActiveLead = {
  kind: ChatLeadKind;
  initialRequest: string;
};

type ChatLocale = "ar" | "en";

type AssistantCopy = {
  enabled: boolean;
  name: string;
  assistantRole: string;
  onlineLabel: string;
  avatar: string;
  welcome: string;
  placeholder: string;
  send: string;
  typing: string;
  leadComplete: Record<ChatLeadKind, string>;
  leadActions: Record<ChatLeadKind, string>;
};

type AssistantSettings = Partial<Omit<AssistantCopy, "leadActions" | "leadComplete">> & {
  leadActions?: Partial<Record<ChatLeadKind, string>>;
  leadComplete?: Partial<Record<ChatLeadKind, string>>;
};

const SARAH_AVATAR_SRC = "/images/sarah-al-otaibi-concierge.jpg";

const DEFAULT_ASSISTANT_COPY: Record<ChatLocale, AssistantCopy> = {
  ar: {
    enabled: true,
    name: "سارة العتيبي",
    assistantRole: "مساعدتك الافتراضية في سويس بلو",
    onlineLabel: "متاحة الآن",
    avatar: SARAH_AVATAR_SRC,
    welcome: "معك سارة من سويس بلو، وش أقدر أخدمك فيه اليوم؟ حجز، أو سؤال عن فروعنا، أو أي شي تحتاجه.",
    placeholder: "اكتب سؤالك هنا...",
    send: "إرسال",
    typing: "سارة تكتب ..",
    leadComplete: {
      booking: "وصل طلب الحجز لفريق الحجوزات، وبيتواصلون معك قريب إن شاء الله.",
      corporate: "وصل طلب الشركات لفريق الحجوزات، وبيتواصلون معك قريب إن شاء الله.",
      career: "وصل طلبك لفريق التوظيف، وبيتواصلون معك قريب إن شاء الله.",
      support: "وصل طلبك مع ملخص المحادثة لفريق الحجوزات، وبيتواصلون معك قريب إن شاء الله.",
      complaint: "وصلتنا شكواك، وبيتواصل معك فريق علاقات الضيوف في أقرب وقت. وللحالات العاجلة اتصل على 920019474.",
    },
    leadActions: {
      booking: "طلب حجز",
      corporate: "طلب شركات",
      career: "استفسار وظيفي",
      support: "التحدث مع موظف",
      complaint: "تقديم شكوى",
    },
  },
  en: {
    enabled: true,
    name: "Sarah Al-Otaibi",
    assistantRole: "Swiss Blue virtual concierge",
    onlineLabel: "Online now",
    avatar: SARAH_AVATAR_SRC,
    welcome: "Hello, I am Sarah. How can I help with your stay or a Swiss Blue destination today?",
    placeholder: "Type your question...",
    send: "Send",
    typing: "Sarah is writing ..",
    leadComplete: {
      booking: "Your booking request has been sent to reservations. The team will contact you shortly.",
      corporate: "Your corporate request has been sent to reservations. The team will contact you shortly.",
      career: "Your career enquiry has been sent to the careers team. They will contact you shortly.",
      support: "Your request and conversation summary have been sent to reservations. The team will contact you shortly.",
      complaint: "We have received your complaint. Our guest relations team will contact you as soon as possible. For anything urgent, call 920019474.",
    },
    leadActions: {
      booking: "Booking help",
      corporate: "Corporate help",
      career: "Career help",
      support: "Speak to the team",
      complaint: "Make a complaint",
    },
  },
};

function nonEmpty(value: string | undefined, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function typingCopy(value: string | undefined, fallback: string) {
  const copy = nonEmpty(value, fallback);
  const normalized = copy.trim().toLocaleLowerCase();
  return ["thinking...", "writing...", "writing ..", "يكتب الآن...", "يكتب الان..."].includes(normalized)
    ? fallback
    : copy;
}

function cleanAssistantText(text: string) {
  return text
    .replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    // The widget shows plain text, so drop markdown emphasis and heading marks.
    // A markdown link becomes its bare URL, which the widget turns into a link.
    .replace(/\[([^\]\n]+)\]\((https:\/\/[^)\s]+)\)/g, "$2")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\*\s+/gm, "- ")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

// Only links to Swiss Blue booking, Google Maps and the careers page become clickable; any other URL stays text.
const LINK_PATTERN = /https:\/\/[^\s<>"'()]+/g;

const SITE_HOSTS = new Set(["swissblue.sa", "www.swissblue.sa"]);
const CAREERS_PATHS = new Set(["/careers", "/en/careers"]);

function isCareersLink(url: URL) {
  return SITE_HOSTS.has(url.hostname) && CAREERS_PATHS.has(url.pathname.replace(/\/$/, ""));
}

function linkLabel(url: URL, isArabic: boolean) {
  if (url.hostname === "book.swissblue.sa") return isArabic ? "احجز أونلاين" : "Book online";
  if (isCareersLink(url)) return isArabic ? "صفحة الوظائف" : "Careers page";
  if (url.pathname.startsWith("/maps/dir")) return isArabic ? "الاتجاهات في خرائط Google" : "Directions in Google Maps";
  return isArabic ? "الموقع على خرائط Google" : "Open in Google Maps";
}

function allowedLink(raw: string) {
  try {
    const url = new URL(raw.replace(/[.,;:!?،؛]+$/, ""));
    const isMaps = (url.hostname === "www.google.com" || url.hostname === "google.com") && url.pathname.startsWith("/maps");
    return url.protocol === "https:" && (isMaps || url.hostname === "book.swissblue.sa" || isCareersLink(url)) ? url : null;
  } catch {
    return null;
  }
}

function LinkedLine({ line, isArabic }: { line: string; isArabic: boolean }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of line.matchAll(LINK_PATTERN)) {
    const url = allowedLink(match[0]);
    if (!url) continue;
    const start = match.index ?? 0;
    const trimmed = match[0].replace(/[.,;:!?،؛]+$/, "");
    if (start > last) parts.push(line.slice(last, start));
    parts.push(
      <a key={start} className="sb-ai-chat-link" href={url.toString()} target="_blank" rel="noopener noreferrer">
        {linkLabel(url, isArabic)}
      </a>,
    );
    last = start + trimmed.length;
  }
  if (last < line.length) parts.push(line.slice(last));
  return <>{parts}</>;
}

function FormattedChatText({ text, isArabic = false }: { text: string; isArabic?: boolean }) {
  // Group lines into paragraphs and bullet lists, so a list shows as a list
  // even when the reply has no blank line before or after it.
  const groups: { list: boolean; lines: string[] }[] = [];
  let previousBlank = true;
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      previousBlank = true;
      continue;
    }
    const list = /^[-•]\s+/.test(line);
    const last = groups[groups.length - 1];
    if (last && last.list === list && (list || !previousBlank)) {
      last.lines.push(line);
    } else {
      groups.push({ list, lines: [line] });
    }
    previousBlank = false;
  }

  return (
    <>
      {groups.map((group, groupIndex) => group.list ? (
        <ul key={`group-${groupIndex}`}>
          {group.lines.map((line, lineIndex) => (
            <li key={`item-${lineIndex}`}><LinkedLine line={line.replace(/^[-•]\s+/, "")} isArabic={isArabic} /></li>
          ))}
        </ul>
      ) : (
        <p key={`group-${groupIndex}`}>
          {group.lines.map((line, lineIndex) => (
            <Fragment key={`line-${lineIndex}`}>
              {lineIndex > 0 ? <br /> : null}
              <LinkedLine line={line} isArabic={isArabic} />
            </Fragment>
          ))}
        </p>
      ))}
    </>
  );
}

function getAssistantCopy(locale: ChatLocale, settings?: AssistantSettings): AssistantCopy {
  const fallback = DEFAULT_ASSISTANT_COPY[locale];

  return {
    enabled: typeof settings?.enabled === "boolean" ? settings.enabled : fallback.enabled,
    name: nonEmpty(settings?.name, fallback.name),
    assistantRole: nonEmpty(settings?.assistantRole, fallback.assistantRole),
    onlineLabel: nonEmpty(settings?.onlineLabel, fallback.onlineLabel),
    avatar: nonEmpty(settings?.avatar, fallback.avatar),
    welcome: nonEmpty(settings?.welcome, fallback.welcome),
    placeholder: nonEmpty(settings?.placeholder, fallback.placeholder),
    send: nonEmpty(settings?.send, fallback.send),
    typing: typingCopy(settings?.typing, fallback.typing),
    leadActions: { ...fallback.leadActions, ...settings?.leadActions },
    leadComplete: { ...fallback.leadComplete, ...settings?.leadComplete },
  };
}

function firstName(name: string) {
  return name.split(" ")[0] || name;
}

function isAdminPath(pathname: string | null) {
  return Boolean(
    pathname === "/admin" ||
      pathname === "/studio" ||
      pathname?.startsWith("/admin/") ||
      pathname?.startsWith("/studio/"),
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5.25 18.5 3.8 21l3.15-.85A8.5 8.5 0 1 0 3.5 13.5c0 1.8.56 3.48 1.75 5Z" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m21 3-7.25 18-3.25-7.25L3.25 10.5 21 3Z" />
      <path d="m10.5 13.75 4.25-4.25" />
    </svg>
  );
}

export default function AiChatWidget({
  settings = {},
}: {
  settings?: Partial<Record<ChatLocale, AssistantSettings>>;
}) {
  const pathname = usePathname();
  const locale: ChatLocale = pathname === "/en" || pathname?.startsWith("/en/") ? "en" : "ar";
  const isArabic = locale === "ar";
  const [consentResolved, setConsentResolved] = useState(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [streamStarted, setStreamStarted] = useState(false);
  const [sessionNudged, setSessionNudged] = useState(false);
  const [activeLead, setActiveLead] = useState<ActiveLead | null>(null);
  const [visitor, setVisitor] = useState<ChatVisitor | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const copy = getAssistantCopy(locale, settings[locale]);
  const avatarAlt = isArabic
    ? `صورة رمزية لـ${copy.name}، المساعدة الافتراضية`
    : `Illustrated portrait of ${copy.name}, the virtual concierge`;
  const openLabel = isArabic ? `بدء محادثة مع ${copy.name}` : `Start a chat with ${copy.name}`;
  const closeLabel = isArabic ? `إغلاق محادثة ${copy.name}` : `Close ${copy.name}'s chat`;

  useEffect(() => {
    function checkConsent() {
      try {
        setConsentResolved(Boolean(window.localStorage.getItem(CONSENT_STORAGE_KEY)));
        setVisitor(readChatVisitor());
      } catch {
        setConsentResolved(true);
      }
    }
    checkConsent();
    window.addEventListener(CONSENT_EVENT, checkConsent);
    return () => window.removeEventListener(CONSENT_EVENT, checkConsent);
  }, []);

  useEffect(() => {
    if (open && visitor) inputRef.current?.focus();
  }, [open, visitor]);

  const close = useCallback(() => {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close, open]);

  useEffect(() => {
    const messagesElement = messagesRef.current;
    if (!messagesElement) return;
    messagesElement.scrollTo({ top: messagesElement.scrollHeight, behavior: "smooth" });
  }, [activeLead, error, messages, sending]);

  useEffect(() => {
    if (!open || sending || activeLead || sessionNudged || messages.length === 0) return;
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== "assistant") return;

    const timer = window.setTimeout(() => {
      setSessionNudged(true);
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          text: isArabic
            ? "تبي أساعدك بشي ثاني قبل ما نختم؟"
            : "May I help with anything else before we close this conversation?",
        },
      ]);
    }, 120_000);

    return () => window.clearTimeout(timer);
  }, [activeLead, isArabic, messages, open, sending, sessionNudged]);

  if (
    process.env.NEXT_PUBLIC_AI_CHAT_ENABLED !== "true" ||
    isAdminPath(pathname) ||
    !consentResolved ||
    !copy.enabled
  ) {
    return null;
  }

  function addMessage(role: ChatMessage["role"], text: string) {
    const id = nextId.current++;
    setMessages((current) => [
      ...current,
      { id, role, text: role === "assistant" ? cleanAssistantText(text) : text },
    ]);
    return id;
  }

  function updateMessage(id: number, text: string) {
    setMessages((current) => current.map((item) => item.id === id ? { ...item, text } : item));
  }

  function openLead(kind: ChatLeadKind, initialRequest = "") {
    setError("");
    setActiveLead({ kind, initialRequest });
  }

  function completeLead(kind: ChatLeadKind) {
    setActiveLead(null);
    addMessage("assistant", copy.leadComplete[kind]);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.replace(/\s+/g, " ").trim();
    if (!text || sending || !visitor) return;

    setMessage("");
    setError("");
    setSessionNudged(false);
    setStreamStarted(false);
    addMessage("user", text);
    const history = messages.slice(-8).map((item) => ({ role: item.role, content: item.text }));
    const leadKind = detectChatLeadKind(text);
    if (leadKind) {
      openLead(leadKind, text);
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, locale, history, pagePath: pathname, stream: true, visitorName: visitor.name, visitorPhone: visitor.phone, chatId: chatSessionId() }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error || (isArabic ? "ما قدرت أرسل رسالتك، جرب مرة ثانية." : "Your message could not be sent."));
        return;
      }

      if (!response.body) {
        setError(isArabic ? "ما وصلني الرد، جرب مرة ثانية." : "The response could not be received.");
        return;
      }

      const assistantMessageId = addMessage("assistant", "");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        if (answer) setStreamStarted(true);
        updateMessage(assistantMessageId, answer);
      }
      answer += decoder.decode();

      const cleanedAnswer = cleanAssistantText(answer);
      if (!cleanedAnswer) {
        setMessages((current) => current.filter((item) => item.id !== assistantMessageId));
        setError(isArabic ? "ما وصلني الرد، جرب مرة ثانية." : "The response could not be received.");
        return;
      }
      updateMessage(assistantMessageId, cleanedAnswer);
    } catch {
      setError(isArabic ? "فيه مشكلة في الاتصال، جرب مرة ثانية بعد شوي." : "The assistant could not be reached.");
    } finally {
      setSending(false);
      setStreamStarted(false);
    }
  }

  return (
    <aside
      className={`sb-ai-chat ${isArabic ? "is-rtl" : "is-ltr"}${open ? " is-open" : ""}`}
      dir={isArabic ? "rtl" : "ltr"}
      lang={isArabic ? "ar" : "en"}
    >
      {open ? (
        <section className="sb-ai-chat-panel" role="dialog" aria-label={copy.name}>
          <header className="sb-ai-chat-header">
            <div className="sb-ai-chat-profile">
              <Image className="sb-ai-chat-avatar" src={copy.avatar} alt={avatarAlt} width={48} height={48} />
              <div className="sb-ai-chat-profile-copy">
                <strong>{copy.name}</strong>
                <span>{copy.assistantRole}</span>
                <span className="sb-ai-chat-status"><i aria-hidden="true" />{copy.onlineLabel}</span>
              </div>
            </div>
            <button type="button" className="sb-ai-chat-icon-button" onClick={close} aria-label={closeLabel}>
              <CloseIcon />
            </button>
          </header>
          <div ref={messagesRef} className="sb-ai-chat-messages" aria-live="polite">
            {activeLead ? (
              <AiChatLeadForm
                kind={activeLead.kind}
                locale={locale}
                initialRequest={activeLead.initialRequest}
                initialName={visitor?.name}
                initialContact={visitor?.phone}
                transcript={messages.slice(-8).map((item) => `${item.role}: ${item.text}`).join("\n")}
                onCancel={() => setActiveLead(null)}
                onComplete={completeLead}
              />
            ) : !visitor ? (
              <AiChatVisitorForm
                locale={locale}
                pagePath={pathname ?? ""}
                onComplete={(details) => {
                  setVisitor(details);
                  window.requestAnimationFrame(() => inputRef.current?.focus());
                }}
              />
            ) : (
              <>
                <div className="sb-ai-chat-welcome">
                  <Image className="sb-ai-chat-welcome-avatar" src={copy.avatar} alt="" aria-hidden="true" width={32} height={32} />
                  <p>{isArabic ? `هلا والله ${firstName(visitor.name)}! ` : `Hi ${firstName(visitor.name)}! `}{copy.welcome}</p>
                </div>
                {messages.length === 0 ? (
                  <div className="sb-ai-chat-actions" aria-label={isArabic ? "وش نقدر نسوي لك" : "Ways we can help"}>
                    {(Object.keys(copy.leadActions) as ChatLeadKind[]).filter((kind) => kind !== "support" && kind !== "career").map((kind) => (
                      <button key={kind} type="button" onClick={() => openLead(kind)}>{copy.leadActions[kind]}</button>
                    ))}
                  </div>
                ) : null}
                {messages.filter((item) => item.text).map((item) => (
                  <div className={`sb-ai-chat-message is-${item.role}`} key={item.id}>
                    <FormattedChatText text={item.text} isArabic={isArabic} />
                  </div>
                ))}
              </>
            )}
            {sending && !streamStarted ? <p className="sb-ai-chat-typing">{copy.typing}</p> : null}
            {error ? <p className="sb-ai-chat-error" role="alert">{error}</p> : null}
          </div>
          <form className="sb-ai-chat-form" onSubmit={submit}>
            <textarea
              ref={inputRef}
              value={message}
              onChange={(event) => setMessage(event.target.value.slice(0, 800))}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={copy.placeholder}
              aria-label={copy.placeholder}
              dir={isArabic ? "rtl" : "ltr"}
              lang={isArabic ? "ar" : "en"}
              rows={1}
              maxLength={800}
              disabled={sending || Boolean(activeLead) || !visitor}
            />
            <button type="submit" className="sb-ai-chat-send" aria-label={copy.send} disabled={sending || Boolean(activeLead) || !visitor || !message.trim()}>
              <SendIcon />
            </button>
          </form>
        </section>
      ) : null}
      <button ref={triggerRef} type="button" className="sb-ai-chat-trigger" onClick={() => { trackAnalyticsEvent("chat_opened", { locale }); setOpen(true); }} aria-label={openLabel}>
        <span className="sb-ai-chat-trigger-avatar">
          <Image src={copy.avatar} alt="" aria-hidden="true" width={64} height={64} />
        </span>
        <span className="sb-ai-chat-trigger-badge"><ChatIcon /></span>
        <span className="sb-ai-chat-trigger-presence" aria-hidden="true" />
      </button>
    </aside>
  );
}
