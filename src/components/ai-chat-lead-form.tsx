"use client";

import { useState } from "react";
import type { ChatLeadKind } from "@/lib/chat-leads";
import type { ChatLocale } from "@/lib/ai-chat";
import { trackAnalyticsEvent } from "@/lib/analytics-events";
import { chatSessionId } from "@/lib/chat-session";

type Copy = {
  title: Record<ChatLeadKind, string>;
  intro: Record<ChatLeadKind, string>;
  name: string;
  contact: string;
  request: string;
  submit: string;
  cancel: string;
  sending: string;
};

const COPY: Record<ChatLocale, Copy> = {
  en: {
    title: {
      booking: "Booking request",
      corporate: "Corporate request",
      career: "Career enquiry",
      support: "Speak to our team",
      complaint: "Make a complaint",
    },
    intro: {
      booking: "Share your details and our reservations team will follow up.",
      corporate: "Share your details and our corporate reservations team will follow up.",
      career: "Share your details and our careers team will follow up.",
      support: "Share your contact details and our reservations team will continue from this conversation.",
      complaint: "Tell us what happened and our guest relations team will contact you. For anything urgent, call 920019474.",
    },
    name: "Full name",
    contact: "Email or mobile number",
    request: "How can we help?",
    submit: "Send request",
    cancel: "Cancel",
    sending: "Sending...",
  },
  ar: {
    title: {
      booking: "طلب حجز",
      corporate: "طلب شركات",
      career: "استفسار وظيفي",
      support: "التحدث مع الفريق",
      complaint: "تقديم شكوى",
    },
    intro: {
      booking: "اكتب بياناتك، وفريق الحجوزات بيتواصل معك.",
      corporate: "اكتب بياناتك، وفريق حجوزات الشركات بيتواصل معك.",
      career: "اكتب بياناتك، وفريق التوظيف بيتواصل معك.",
      support: "اكتب بيانات التواصل، وفريق الحجوزات بيكمل معك من نفس المحادثة.",
      complaint: "اكتب لنا وش صار، وبيتواصل معك فريق علاقات الضيوف. وللحالات العاجلة اتصل على 920019474.",
    },
    name: "الاسم الكامل",
    contact: "البريد الإلكتروني أو رقم الجوال",
    request: "وش نقدر نسوي لك؟",
    submit: "أرسل الطلب",
    cancel: "إلغاء",
    sending: "لحظات...",
  },
};

type Props = {
  kind: ChatLeadKind;
  locale: ChatLocale;
  onCancel: () => void;
  onComplete: (kind: ChatLeadKind) => void;
  initialRequest?: string;
  initialName?: string;
  initialContact?: string;
  transcript?: string;
};

export default function AiChatLeadForm({ kind, locale, onCancel, onComplete, initialRequest = "", initialName = "", initialContact = "", transcript = "" }: Props) {
  const copy = COPY[locale];
  const [fullName, setFullName] = useState(initialName);
  const [contact, setContact] = useState(initialContact);
  const [request, setRequest] = useState(initialRequest);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    setError("");
    setSending(true);
    try {
      const response = await fetch("/api/ai-chat/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, locale, fullName, contact, request, transcript, chatId: chatSessionId(), company_url: "" }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error || (locale === "ar" ? "ما قدرنا نرسل الطلب، جرب مرة ثانية." : "Your request could not be sent."));
        return;
      }
      trackAnalyticsEvent("chat_lead_submitted", { locale, lead_kind: kind });
      onComplete(kind);
    } catch {
      setError(locale === "ar" ? "فيه مشكلة في الاتصال، جرب مرة ثانية بعد شوي." : "The request service could not be reached.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="sb-ai-chat-lead" dir={locale === "ar" ? "rtl" : "ltr"} lang={locale} onSubmit={submit}>
      <div className="sb-ai-chat-lead-heading">
        <h3>{copy.title[kind]}</h3>
        <p>{copy.intro[kind]}</p>
      </div>
      <label className="sb-ai-chat-lead-field">
        <span>{copy.name}</span>
        <input
          autoFocus
          autoComplete="name"
          disabled={sending}
          maxLength={120}
          onChange={(event) => setFullName(event.target.value)}
          required
          value={fullName}
        />
      </label>
      <label className="sb-ai-chat-lead-field">
        <span>{copy.contact}</span>
        <input
          autoComplete="email"
          dir="auto"
          disabled={sending}
          inputMode="email"
          maxLength={160}
          onChange={(event) => setContact(event.target.value)}
          required
          value={contact}
        />
      </label>
      <label className="sb-ai-chat-lead-field">
        <span>{copy.request}</span>
        <textarea
          disabled={sending}
          maxLength={2000}
          onChange={(event) => setRequest(event.target.value)}
          required
          rows={3}
          value={request}
        />
      </label>
      {error ? <p className="sb-ai-chat-lead-error" role="alert">{error}</p> : null}
      <div className="sb-ai-chat-lead-actions">
        <button type="button" className="sb-ai-chat-lead-cancel" disabled={sending} onClick={onCancel}>{copy.cancel}</button>
        <button type="submit" className="sb-ai-chat-lead-submit" disabled={sending}>
          {sending ? copy.sending : copy.submit}
        </button>
      </div>
    </form>
  );
}
