import { createClient } from "next-sanity";
import { dataset, projectId, apiVersion } from "@/sanity/env";

/**
 * The admin knowledge base: public links and PDFs whose plain text the website
 * chat may quote. The list of sources lives in one small Sanity document; each
 * source's text lives in its own document, `chat-knowledge-text.<id>`. Sanity
 * never serves documents whose id contains a dot without a token, so the text
 * stays private even in a public dataset.
 */
const INDEX_ID = "chat-knowledge-base";
const TEXT_ID_PREFIX = "chat-knowledge-text.";

/** Largest text kept per source (about 60 pages of dense text). */
export const MAX_SOURCE_TEXT_CHARS = 200_000;

export type ChatKnowledgeSource = {
  id: string;
  kind: "pdf" | "url";
  title: string;
  sourceUrl?: string;
  /**
   * `ready`: the text is stored and the chat reads it.
   * `reimport`: added before the move from OpenAI; only OpenAI held its text,
   * so the link must be imported again or the PDF uploaded again.
   */
  status: "ready" | "reimport";
  characters?: number;
  createdAt: string;
};

/** A source as stored. Entries from the OpenAI era carry fileId/vectorStoreFileId and no `characters`. */
type StoredSource = Omit<ChatKnowledgeSource, "status"> & {
  status?: string;
  fileId?: string;
  vectorStoreFileId?: string;
};

export type ChatKnowledgeText = {
  sourceId: string;
  title: string;
  sourceUrl?: string;
  text: string;
};

function readToken() {
  return process.env.SANITY_READ ?? process.env.SANITY_API_READ_TOKEN ?? process.env.SANITY_API_WRITE_TOKEN;
}

function sanityClient(token?: string) {
  if (!projectId || !dataset || !token) return null;
  return createClient({ projectId, dataset, apiVersion, token, useCdn: false });
}

function writeClient() {
  const client = sanityClient(process.env.SANITY_API_WRITE_TOKEN);
  if (!client) throw new Error("Chat knowledge storage is not configured.");
  return client;
}

/** Sanity stores the sources and Claude reads uploaded PDFs, so both are required. */
export function isChatKnowledgeConfigured() {
  return Boolean(projectId && dataset && process.env.SANITY_API_WRITE_TOKEN && process.env.ANTHROPIC_API_KEY);
}

function normalizeSource(source: StoredSource): ChatKnowledgeSource {
  const ready = source.status === "ready" && typeof source.characters === "number";
  return {
    id: source.id,
    kind: source.kind === "pdf" ? "pdf" : "url",
    title: source.title,
    ...(source.sourceUrl ? { sourceUrl: source.sourceUrl } : {}),
    status: ready ? "ready" : "reimport",
    ...(ready ? { characters: source.characters } : {}),
    createdAt: source.createdAt,
  };
}

export async function listChatKnowledgeSources(): Promise<ChatKnowledgeSource[]> {
  const client = sanityClient(readToken());
  if (!client) return [];

  const sources = await client.fetch<StoredSource[] | null>(
    `*[_id == $id][0].sources`,
    { id: INDEX_ID },
    { cache: "no-store" },
  );
  return Array.isArray(sources) ? sources.map(normalizeSource) : [];
}

function textDocumentId(sourceId: string) {
  return `${TEXT_ID_PREFIX}${sourceId}`;
}

/**
 * Saves a source and its text in one transaction. A source with the same id
 * (a re-import) is replaced in place.
 */
export async function saveChatKnowledgeSource(
  source: Omit<ChatKnowledgeSource, "status" | "characters">,
  text: string,
) {
  const stored: ChatKnowledgeSource = { ...source, status: "ready", characters: text.length };
  const sources = await listChatKnowledgeSources();
  const position = sources.findIndex((item) => item.id === source.id);
  const next = position === -1
    ? [stored, ...sources]
    : sources.map((item) => (item.id === source.id ? stored : item));

  await writeClient()
    .transaction()
    .createOrReplace({
      _id: textDocumentId(source.id),
      _type: "chatKnowledgeText",
      sourceId: source.id,
      title: source.title,
      ...(source.sourceUrl ? { sourceUrl: source.sourceUrl } : {}),
      text,
    })
    .createOrReplace({
      _id: INDEX_ID,
      _type: "chatKnowledgeBase",
      sources: next,
      updatedAt: new Date().toISOString(),
    })
    .commit();
  cached = null;
  return stored;
}

export async function removeChatKnowledgeSource(id: string) {
  const sources = await listChatKnowledgeSources();
  const source = sources.find((item) => item.id === id) ?? null;
  if (!source) return null;
  await writeClient()
    .transaction()
    .createOrReplace({
      _id: INDEX_ID,
      _type: "chatKnowledgeBase",
      sources: sources.filter((item) => item.id !== id),
      updatedAt: new Date().toISOString(),
    })
    .delete(textDocumentId(id))
    .commit();
  cached = null;
  return source;
}

const CACHE_MS = 5 * 60 * 1000;
let cached: { at: number; texts: ChatKnowledgeText[] } | null = null;

/**
 * The stored texts of every ready source, for the chat. Kept in memory for five
 * minutes per server instance, so chat questions cost at most one Sanity read
 * every five minutes; admin changes reach other instances within that time.
 */
export async function loadChatKnowledgeTexts(): Promise<ChatKnowledgeText[]> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.texts;
  const client = sanityClient(readToken());
  if (!client) return [];

  const texts = await client.fetch<ChatKnowledgeText[] | null>(
    `*[_type == "chatKnowledgeText" && sourceId in *[_id == $index][0].sources[status == "ready"].id]{
      sourceId, title, sourceUrl, text
    }`,
    { index: INDEX_ID },
    { cache: "no-store" },
  );
  const valid = (Array.isArray(texts) ? texts : []).filter(
    (item) => typeof item?.text === "string" && item.text.length > 0,
  );
  cached = { at: Date.now(), texts: valid };
  return valid;
}
