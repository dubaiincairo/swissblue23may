import Anthropic from "@anthropic-ai/sdk";

/**
 * Reads the text of an uploaded PDF once, when an admin adds it to the chat
 * knowledge base. Claude Haiku 5.5 reads Arabic and scanned pages that PDF
 * text libraries often scramble, for about a tenth of a cent per page.
 */
const DEFAULT_MODEL = "claude-haiku-5-5";
// About 200,000 characters of text, the most a source may store.
const MAX_OUTPUT_TOKENS = 64_000;
// Leaves room inside the route's 300-second limit.
const REQUEST_TIMEOUT_MS = 270_000;

const INSTRUCTIONS = `Transcribe all of the text in this PDF as plain text.
- Keep the original language of every passage. Do not translate.
- Keep headings, lists, prices, times, phone numbers and names exactly as written.
- Write each table row on its own line, with the cells separated by " | ", and repeat the column headings at the top of each table.
- For text inside pictures, transcribe the text; do not describe the pictures.
- Do not summarize, comment, or add anything that is not in the document. Output only the transcription.`;

let client: Anthropic | null = null;

export async function extractPdfText(pdf: Buffer) {
  client ??= new Anthropic({ timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 });
  const stream = client.messages.stream({
    model: process.env.CLAUDE_PDF_MODEL?.trim() || DEFAULT_MODEL,
    max_tokens: MAX_OUTPUT_TOKENS,
    // A transcription needs no reasoning; turning thinking off keeps the cost to the text itself.
    thinking: { type: "disabled" },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: { type: "base64", media_type: "application/pdf", data: pdf.toString("base64") },
          },
          { type: "text", text: INSTRUCTIONS },
        ],
      },
    ],
  });

  let message: Anthropic.Message;
  try {
    message = await stream.finalMessage();
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      console.error("[chat-knowledge] PDF reading failed", {
        status: error.status,
        type: error.type,
        requestId: error.requestID,
        message: error.message,
      });
      if (error instanceof Anthropic.BadRequestError) {
        throw new Error("Claude could not read this PDF. Check that it is not password-protected or damaged.");
      }
    }
    throw new Error("Claude could not read this PDF right now. Please try again shortly.");
  }

  if (message.stop_reason === "refusal") {
    throw new Error("Claude declined to read this PDF.");
  }
  const text = message.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("")
    .trim();
  console.info("[chat-knowledge] PDF read", {
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    truncated: message.stop_reason === "max_tokens",
  });
  return { text, truncated: message.stop_reason === "max_tokens" };
}
