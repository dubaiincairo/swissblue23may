import Anthropic from "@anthropic-ai/sdk";

/**
 * Text for the CMS editor's "translate" and "rephrase" buttons. Claude Haiku 5.5
 * handles Arabic-English editorial work for about two hundredths of a cent per
 * typical field (owner's choice, Dec 2026). CLAUDE_EDITOR_MODEL overrides it.
 */
const DEFAULT_MODEL = "claude-haiku-5-5";
// The longest allowed field (6,000 characters) can take Haiku 20-30 seconds to translate.
const REQUEST_TIMEOUT_MS = 60_000;

let client: Anthropic | null = null;

export async function generateEditorialText({
  instructions,
  input,
  maxOutputTokens = 4_000,
}: {
  instructions: string;
  input: string;
  maxOutputTokens?: number;
}) {
  // The SDK reads ANTHROPIC_API_KEY. One quick retry, inside the editor's wait.
  client ??= new Anthropic({ timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 });

  let message: Anthropic.Message;
  try {
    message = await client.messages.create({
      model: process.env.CLAUDE_EDITOR_MODEL?.trim() || DEFAULT_MODEL,
      max_tokens: maxOutputTokens,
      // Translating or rewording a field needs no reasoning; thinking off keeps the cost to the text itself.
      thinking: { type: "disabled" },
      system: instructions,
      messages: [{ role: "user", content: input }],
    });
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      // The routes read `status` (429 -> "limit reached", anything else -> "failed").
      console.error("[editor-ai] Claude request failed", {
        status: error.status,
        type: error.type,
        requestId: error.requestID,
        message: error.message,
      });
    }
    throw error;
  }

  if (message.stop_reason === "refusal") throw new Error("Claude declined this text.");
  // A cut-off translation must never be written into the field.
  if (message.stop_reason === "max_tokens") throw new Error("Claude's answer was cut off.");

  const text = message.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("")
    .trim();
  if (!text) throw new Error("Claude returned no text.");

  console.info("[editor-ai] done", {
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
  });
  return text;
}
