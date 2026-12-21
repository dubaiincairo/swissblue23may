/**
 * Copies the website chat into the Swiss Blue chat system (Chatwoot inbox "دردشة الموقع (سارة)"), so customer service can
 * read Sarah's chats and take the ones handed to a person. Server only. Never blocks or breaks the chat: errors are logged.
 *
 * Env: SITE_CHAT_URL (default: FORM_ALERT_URL with form-alert → site-chat, i.e.
 *      https://whatsapp.swissblue.sa/swissblue-bot/site-chat), SITE_CHAT_KEY (default FORM_ALERT_KEY, header x-form-alert-key).
 */
export type SiteChatEvent = {
  event: "start" | "turn" | "lead";
  chatId: string;
  name?: string;
  phone?: string;
  email?: string;
  locale?: string;
  pagePath?: string;
  message?: string;
  answer?: string;
  kind?: string;
  request?: string;
};

function env(name: string) {
  return process.env[name]?.trim() ?? "";
}

export function cleanChatId(value: unknown) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(value) ? value : "";
}

export async function mirrorSiteChat(event: SiteChatEvent) {
  const url = env("SITE_CHAT_URL") || env("FORM_ALERT_URL").replace(/form-alert$/, "site-chat");
  const key = env("SITE_CHAT_KEY") || env("FORM_ALERT_KEY");
  if (!url || !key || !url.endsWith("site-chat") || !cleanChatId(event.chatId)) return;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "x-form-alert-key": key, "Content-Type": "application/json" },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) console.error("[site-chat] chat system answered", response.status);
  } catch (error) {
    console.error("[site-chat] chat system unreachable", error instanceof Error ? error.message : error);
  }
}
