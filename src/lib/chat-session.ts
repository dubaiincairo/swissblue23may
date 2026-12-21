/**
 * One id per website chat (browser tab session). The server sends it with every message to the Swiss Blue chat system
 * (Chatwoot inbox "دردشة الموقع (سارة)"), so all messages of one visit land in one conversation there.
 */
const KEY = "sb-chat-id-v1";

export function chatSessionId(): string {
  try {
    const saved = window.sessionStorage.getItem(KEY);
    if (saved && /^[A-Za-z0-9_-]{8,64}$/.test(saved)) return saved;
    const id = (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");
    window.sessionStorage.setItem(KEY, id);
    return id;
  } catch {
    return "";
  }
}
