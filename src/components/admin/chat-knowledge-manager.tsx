"use client";

import { Database, FileText, FileUp, Link2, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatKnowledgeSource } from "@/lib/chat-knowledge";
import type { Language } from "./types";

type KnowledgeResponse = {
  configured: boolean;
  sources: ChatKnowledgeSource[];
  error?: string;
};

export function ChatKnowledgeManager({ language }: { language: Language }) {
  const [sources, setSources] = useState<ChatKnowledgeSource[]>([]);
  const [configured, setConfigured] = useState(true);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<"load" | "url" | "file" | string | null>("load");
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  // Set while the file picker is open to upload a PDF again for an entry from before the move from OpenAI.
  const replaceIdRef = useRef<string | null>(null);
  const ar = language === "ar";

  const refresh = useCallback(async () => {
    setBusy((current) => current ?? "load");
    setMessage("");
    try {
      const response = await fetch("/api/admin/chat-knowledge", { cache: "no-store" });
      const data = (await response.json()) as KnowledgeResponse;
      if (!response.ok) throw new Error(data.error || "Could not load sources.");
      setConfigured(data.configured);
      setSources(data.sources ?? []);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not load sources.");
    } finally {
      setBusy(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/chat-knowledge", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json()) as KnowledgeResponse;
        if (!response.ok) throw new Error(data.error || "Could not load sources.");
        return data;
      })
      .then((data) => {
        if (!active) return;
        setConfigured(data.configured);
        setSources(data.sources ?? []);
      })
      .catch((cause: unknown) => {
        if (active) setMessage(cause instanceof Error ? cause.message : "Could not load sources.");
      })
      .finally(() => {
        if (active) setBusy(null);
      });

    return () => {
      active = false;
    };
  }, []);

  async function addUrl() {
    if (!url.trim() || busy) return;
    setBusy("url");
    setMessage("");
    try {
      const response = await fetch("/api/admin/chat-knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = (await response.json()) as { source?: ChatKnowledgeSource; error?: string };
      if (!response.ok || !data.source) throw new Error(data.error || "Could not add the link.");
      setSources((current) => [data.source!, ...current]);
      setUrl("");
      setMessage(ar ? "تمت إضافة الرابط إلى قاعدة المعرفة." : "The link was added to the knowledge base.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not add the link.");
    } finally {
      setBusy(null);
    }
  }

  async function addFile(file: File) {
    const replaceId = replaceIdRef.current;
    replaceIdRef.current = null;
    if (busy) return;
    setBusy("file");
    setMessage(ar ? "جار قراءة الملف. قد يستغرق الملف الطويل بضع دقائق." : "Reading the PDF. A long file can take a few minutes.");
    const form = new FormData();
    form.set("file", file);
    if (replaceId) form.set("replaceId", replaceId);
    try {
      const response = await fetch("/api/admin/chat-knowledge", { method: "POST", body: form });
      if (response.status === 413) throw new Error(ar ? "حجم الملف أكبر من 4 ميجابايت." : "The PDF is larger than 4 MB.");
      const data = (await response.json()) as { source?: ChatKnowledgeSource; error?: string };
      if (!response.ok || !data.source) throw new Error(data.error || "Could not upload the PDF.");
      setSources((current) => [data.source!, ...current.filter((item) => item.id !== replaceId)]);
      setMessage(ar ? "تمت إضافة ملف PDF إلى قاعدة المعرفة." : "The PDF was added to the knowledge base.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not upload the PDF.");
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function reimportLink(source: ChatKnowledgeSource) {
    if (busy) return;
    setBusy(source.id);
    setMessage("");
    try {
      const response = await fetch("/api/admin/chat-knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reimportId: source.id }),
      });
      const data = (await response.json()) as { source?: ChatKnowledgeSource; error?: string };
      if (!response.ok || !data.source) throw new Error(data.error || "Could not re-import the link.");
      setSources((current) => current.map((item) => (item.id === source.id ? data.source! : item)));
      setMessage(ar ? "تمت إعادة استيراد الرابط." : "The link was imported again.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not re-import the link.");
    } finally {
      setBusy(null);
    }
  }

  function uploadAgain(source: ChatKnowledgeSource) {
    if (busy) return;
    replaceIdRef.current = source.id;
    fileRef.current?.click();
  }

  async function removeSource(source: ChatKnowledgeSource) {
    if (busy) return;
    if (!window.confirm(ar ? `حذف "${source.title}" من قاعدة المعرفة؟` : `Remove "${source.title}" from the knowledge base?`)) return;
    setBusy(source.id);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/chat-knowledge?id=${encodeURIComponent(source.id)}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not remove the source.");
      setSources((current) => current.filter((item) => item.id !== source.id));
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not remove the source.");
    } finally {
      setBusy(null);
    }
  }

  if (!configured && busy !== "load") {
    return (
      <div className="admin-knowledge-empty" role="status">
        <Database aria-hidden="true" size={26} />
        <strong>{ar ? "قاعدة المعرفة غير مهيأة" : "Knowledge base is not configured"}</strong>
        <p>{ar ? "أضف مفتاح Claude ‏(ANTHROPIC_API_KEY) ورمز الكتابة في Sanity إلى بيئة Vercel." : "Add the Claude key (ANTHROPIC_API_KEY) and the Sanity write token to the Vercel environment."}</p>
      </div>
    );
  }

  return (
    <div className="admin-knowledge-manager">
      <div className="admin-knowledge-intro">
        <Database aria-hidden="true" size={22} />
        <div>
          <strong>{ar ? "مصادر معتمدة للمساعد" : "Approved assistant sources"}</strong>
          <p>{ar ? "أضف روابط عامة أو ملفات PDF موثوقة. يحفظ النظام نصها، ويستخدم المساعد المقاطع المتعلقة بكل سؤال عند صياغة الإجابة." : "Add trusted public links or PDFs. Their text is saved, and the assistant uses the passages that match each question when it answers."}</p>
        </div>
      </div>

      <div className="admin-knowledge-add-grid">
        <div className="admin-knowledge-add-panel">
          <label htmlFor="knowledge-url">{ar ? "رابط صفحة أو مستند" : "Page or document link"}</label>
          <div className="admin-knowledge-url-row">
            <input id="knowledge-url" type="url" value={url} placeholder="https://" onChange={(event) => setUrl(event.target.value)} />
            <button type="button" onClick={addUrl} disabled={!url.trim() || Boolean(busy)}>
              <Link2 aria-hidden="true" size={17} />
              {busy === "url" ? (ar ? "جار الإضافة" : "Adding") : ar ? "إضافة الرابط" : "Add link"}
            </button>
          </div>
        </div>
        <div className="admin-knowledge-add-panel">
          <span>{ar ? "ملف PDF" : "PDF document"}</span>
          <input
            ref={fileRef}
            id="knowledge-pdf"
            className="sr-only"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void addFile(file);
              else replaceIdRef.current = null;
            }}
          />
          <button type="button" className="admin-knowledge-file-button" onClick={() => {
            replaceIdRef.current = null;
            fileRef.current?.click();
          }} disabled={Boolean(busy)}>
            <FileUp aria-hidden="true" size={17} />
            {busy === "file" ? (ar ? "جار القراءة" : "Reading") : ar ? "رفع ملف PDF" : "Upload PDF"}
          </button>
          <small>{ar ? "الحد الأقصى 4 ميجابايت" : "Maximum 4 MB"}</small>
        </div>
      </div>

      {message ? <p className="admin-knowledge-message" role="status">{message}</p> : null}

      <div className="admin-knowledge-list-head">
        <div>
          <strong>{ar ? "المصادر الحالية" : "Current sources"}</strong>
          <span>{sources.length}</span>
        </div>
        <button type="button" aria-label={ar ? "تحديث حالة المصادر" : "Refresh source status"} title={ar ? "تحديث" : "Refresh"} onClick={() => void refresh()} disabled={Boolean(busy)}>
          <RefreshCw aria-hidden="true" size={17} />
        </button>
      </div>

      {sources.length ? (
        <ul className="admin-knowledge-list">
          {sources.map((source) => (
            <li key={source.id}>
              <span className="admin-knowledge-source-icon" aria-hidden="true">
                {source.kind === "pdf" ? <FileText size={18} /> : <Link2 size={18} />}
              </span>
              <div>
                <strong>{source.title}</strong>
                {source.sourceUrl ? <a href={source.sourceUrl} target="_blank" rel="noreferrer">{source.sourceUrl}</a> : null}
                <small>
                  {new Intl.DateTimeFormat(ar ? "ar-SA" : "en", { dateStyle: "medium" }).format(new Date(source.createdAt))}
                  {source.characters ? ` · ${new Intl.NumberFormat(ar ? "ar-SA" : "en").format(source.characters)} ${ar ? "حرف" : "characters"}` : ""}
                </small>
                {source.status === "reimport" ? (
                  <button
                    type="button"
                    className="admin-knowledge-reimport"
                    onClick={() => (source.sourceUrl ? void reimportLink(source) : uploadAgain(source))}
                    disabled={Boolean(busy)}
                  >
                    {source.sourceUrl
                      ? busy === source.id ? (ar ? "جار الاستيراد" : "Importing") : ar ? "إعادة استيراد الرابط" : "Import the link again"
                      : ar ? "ارفع ملف PDF نفسه مرة أخرى" : "Upload the same PDF again"}
                  </button>
                ) : null}
              </div>
              <span className={`admin-knowledge-status ${source.status === "ready" ? "is-completed" : "is-failed"}`}>
                {source.status === "ready" ? (ar ? "جاهز" : "Ready") : ar ? "يحتاج إعادة استيراد" : "Needs re-import"}
              </span>
              <button type="button" className="admin-knowledge-remove" aria-label={ar ? `حذف ${source.title}` : `Remove ${source.title}`} title={ar ? "حذف" : "Remove"} onClick={() => void removeSource(source)} disabled={Boolean(busy)}>
                <Trash2 aria-hidden="true" size={17} />
              </button>
            </li>
          ))}
        </ul>
      ) : busy === "load" ? (
        <div className="admin-knowledge-empty">{ar ? "جار تحميل المصادر..." : "Loading sources..."}</div>
      ) : (
        <div className="admin-knowledge-empty">{ar ? "لم تتم إضافة مصادر بعد." : "No sources have been added yet."}</div>
      )}
    </div>
  );
}
