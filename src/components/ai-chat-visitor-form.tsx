"use client";

import { useState } from "react";
import type { ChatLocale } from "@/lib/ai-chat";
import { trackAnalyticsEvent } from "@/lib/analytics-events";

import { chatSessionId } from "@/lib/chat-session";

export type ChatVisitor = { name: string; phone: string };

export const CHAT_VISITOR_STORAGE_KEY = "sb-chat-visitor-v1";

const COPY: Record<ChatLocale, {
  title: string;
  intro: string;
  name: string;
  phone: string;
  submit: string;
  nameError: string;
  phoneError: string;
}> = {
  en: {
    title: "Welcome to Swiss Blue",
    intro: "I'm Sarah. Share your name and mobile number and I'll be right with you.",
    name: "Your name",
    phone: "Mobile number",
    submit: "Start chat",
    nameError: "Please enter your name.",
    phoneError: "Please enter a valid mobile number, for example 05XXXXXXXX.",
  },
  ar: {
    title: "حياك الله في سويس بلو",
    intro: "معك سارة، اكتب اسمك ورقم جوالك وأكون في خدمتك.",
    name: "اسمك",
    phone: "رقم الجوال",
    submit: "ابدأ المحادثة",
    nameError: "فضلاً اكتب اسمك.",
    phoneError: "فضلاً اكتب رقم جوال صحيح، مثل 05XXXXXXXX.",
  },
};

/** Arabic-Indic digits to Latin, then keep a leading + and digits only. */
export function normalizePhone(value: string) {
  const latin = value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  const trimmed = latin.trim();
  const digits = trimmed.replace(/\D/g, "");
  return trimmed.startsWith("+") ? `+${digits}` : digits;
}

export function validPhone(phone: string) {
  return /^\+?\d{9,15}$/.test(phone);
}

export function readChatVisitor(): ChatVisitor | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(CHAT_VISITOR_STORAGE_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return null;
    const { name, phone } = parsed as Record<string, unknown>;
    if (typeof name !== "string" || typeof phone !== "string" || !name.trim() || !validPhone(phone)) return null;
    return { name: name.trim(), phone };
  } catch {
    return null;
  }
}

/** Sends the visitor's details to the team (the admin chat leads list and an email). */
function saveVisitorForTeam(visitor: ChatVisitor, locale: ChatLocale, pagePath: string) {
  fetch("/api/ai-chat/lead", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "visitor", locale, fullName: visitor.name, contact: visitor.phone, pagePath, chatId: chatSessionId(), company_url: "" }),
    keepalive: true,
  }).catch(() => {
    // The chat still starts; the details stay on the device for request forms.
  });
}

export default function AiChatVisitorForm({
  locale,
  pagePath = "",
  onComplete,
}: {
  locale: ChatLocale;
  pagePath?: string;
  onComplete: (visitor: ChatVisitor) => void;
}) {
  const copy = COPY[locale];
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.replace(/\s+/g, " ").trim();
    const cleanPhone = normalizePhone(phone);
    if (cleanName.length < 2) {
      setError(copy.nameError);
      return;
    }
    if (!validPhone(cleanPhone)) {
      setError(copy.phoneError);
      return;
    }
    const visitor = { name: cleanName, phone: cleanPhone };
    try {
      window.localStorage.setItem(CHAT_VISITOR_STORAGE_KEY, JSON.stringify(visitor));
    } catch {
      // Private browsing: the details still hold for this visit.
    }
    trackAnalyticsEvent("chat_visitor_details", { locale });
    saveVisitorForTeam(visitor, locale, pagePath);
    onComplete(visitor);
  }

  return (
    <form className="sb-ai-chat-lead" dir={locale === "ar" ? "rtl" : "ltr"} lang={locale} onSubmit={submit} noValidate>
      <div className="sb-ai-chat-lead-heading">
        <h3>{copy.title}</h3>
        <p>{copy.intro}</p>
      </div>
      <label className="sb-ai-chat-lead-field">
        <span>{copy.name}</span>
        <input
          autoFocus
          autoComplete="name"
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          required
          value={name}
        />
      </label>
      <label className="sb-ai-chat-lead-field">
        <span>{copy.phone}</span>
        <input
          autoComplete="tel"
          dir="ltr"
          inputMode="tel"
          maxLength={20}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="05XXXXXXXX"
          required
          type="tel"
          value={phone}
        />
      </label>
      {error ? <p className="sb-ai-chat-lead-error" role="alert">{error}</p> : null}
      <div className="sb-ai-chat-lead-actions">
        <button type="submit" className="sb-ai-chat-lead-submit">{copy.submit}</button>
      </div>
    </form>
  );
}
