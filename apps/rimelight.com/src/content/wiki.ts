import { getLocaleUrl } from "@rimelight/i18n";
import { absolute } from "./client";
import type { BaseBlock } from "./types/blocks";

/** The game whose wiki this is. */
const BASE = "/v1/game/grand-tale";
const WIKI = "/franchises/grand-tale/wiki";

/** The address on this site of a page of the wiki, such as `items/copper`. */
export const wikiUrl = (address = ""): string =>
  getLocaleUrl(address === "" ? WIKI : `${WIKI}/${address}`);

/** Where a picture of the game's content is served. */
export const wikiImage = (hash: string): string => `${BASE}/images/${hash}`;

export interface WikiType {
  type: string;
  label: string;
  plural: string;
  address: string;
  count: number;
}
export interface WikiHome {
  version: string;
  date: string;
  languages: string[];
  types: WikiType[];
}
export interface WikiRow {
  id: string;
  name: string;
  address: string;
  intro: string | null;
  code?: number;
  image?: string;
  retired?: boolean;
}
export interface WikiList {
  plural: string;
  records: WikiRow[];
}
/** A piece of a fact: text, the name of another record with its page if it has one, or the sum of what isn't shown. */
export type WikiWord = string | { text: string; to?: string } | { other: string };
export interface WikiPage {
  id: string;
  label: string;
  plural: string;
  list: string;
  name: string;
  address: string;
  /** English, when the wiki isn't in the reader's language yet. */
  language: string;
  intro: string[];
  sections: { name: string; facts: [label: string, words: WikiWord[]][] }[];
  blocks?: BaseBlock[];
  code?: number;
  image?: string;
  retired?: boolean;
}
export type WikiAnswer =
  | { moved: string }
  | { version: string; page: WikiPage; history: { version: string; date: string }[] };

export interface WikiRelease {
  version: string;
  date: string;
  first: boolean;
  text: Record<string, string>;
  records: number;
}
export interface WikiChange {
  name: string;
  kind: "new" | "changed" | "retired" | "returned";
  /** Whether a text or picture is another one. */
  text: boolean;
  /** With whether the number got better or worse for players, when the type says which way is better. */
  facts: [
    label: string,
    before: string | null,
    after: string | null,
    verdict?: "better" | "worse",
  ][];
}
export type WikiNotes = Omit<WikiRelease, "records"> & {
  changes: ({ id: string; type: string; address: string } & Record<string, WikiChange | string>)[];
};
export interface WikiHit {
  name: string;
  label: string;
  address: string;
  intro: string | null;
}
export interface WikiSuggestion {
  id: string;
  name: string | null;
  address: string | null;
  part: string | null;
  text: string;
  status: "new" | "in_review" | "accepted" | "released" | "declined";
  reason: string | null;
  released_in: string | null;
  created_at: string;
}

/** Reads a public file. Null when there is no such page, or the wiki is closed. */
async function read<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const query = new URLSearchParams(params);
  const url = absolute(`${BASE}${path}${query.size > 0 ? `?${query}` : ""}`);
  if (!url) return null;
  try {
    const answer = await fetch(url);
    return answer.ok ? ((await answer.json()) as T) : null;
  } catch (err) {
    console.warn("wiki request failed:", path, err);
    return null;
  }
}

/** The compiler wrote the name and address of what a text mentions. The block renderer reads them as a mention's own. */
function withLinks(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withLinks);
  if (typeof value !== "object" || value === null) return value;
  const node = value as Record<string, unknown>;
  if (node["type"] === "mention" && typeof node["text"] === "string") {
    const to = node["to"];
    return {
      ...node,
      title: node["text"],
      color: "var(--rl-primary-500)",
      href: typeof to === "string" ? wikiUrl(to) : undefined,
    };
  }
  return Object.fromEntries(Object.entries(node).map(([key, part]) => [key, withLinks(part)]));
}

export const wiki = {
  home: (language: string) => read<WikiHome>("", { language }),
  list: (list: string, language: string) =>
    read<WikiList>(`/wiki/${encodeURIComponent(list)}`, { language }),
  page: async (list: string, page: string, language: string): Promise<WikiAnswer | null> => {
    const answer = await read<WikiAnswer>(
      `/wiki/${encodeURIComponent(list)}/${encodeURIComponent(page)}`,
      { language },
    );
    if (!answer || "moved" in answer || !answer.page.blocks) return answer;
    const blocks = withLinks(answer.page.blocks) as BaseBlock[];
    return { ...answer, page: { ...answer.page, blocks } };
  },
  releases: async () => (await read<{ releases: WikiRelease[] }>("/releases"))?.releases ?? null,
  notes: (version: string) => read<WikiNotes>(`/releases/${encodeURIComponent(version)}`),
  search: async (q: string, language: string) =>
    (await read<{ results: WikiHit[] }>("/search", { q, language }))?.results ?? [],
};

/** A deck that a player shared, with the names of its cards. */
export interface SharedBuild {
  address: string;
  name: string;
  /** Null for a player who left. */
  author: string | null;
  hero: string | null;
  cards: Record<string, number>;
  notes: string;
  version: string;
  visibility: "everyone" | "link" | "me";
  pages: { id: string; name: string; address: string; label: string }[];
}
export const sharedBuild = (address: string, language: string): Promise<SharedBuild | null> =>
  read<SharedBuild>(`/builds/${encodeURIComponent(address)}`, { language });

/** What the signed-in player suggested, or the code of what went wrong. Only in the browser, which has the session. */
export async function mySuggestions(): Promise<WikiSuggestion[] | string> {
  const answer = await fetch(`${BASE}/suggestions`).catch(() => null);
  const body = (await answer?.json().catch(() => null)) as {
    suggestions?: WikiSuggestion[];
    error?: string;
  } | null;
  return body?.suggestions ?? body?.error ?? "server_error";
}

/** Sends a suggestion. Returns the code of what went wrong, or null. */
export async function suggest(suggestion: {
  record: string;
  version: string;
  language: string;
  part: string | null;
  seen: string | null;
  text: string;
}): Promise<string | null> {
  const answer = await fetch(`${BASE}/suggestions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(suggestion),
  }).catch(() => null);
  if (answer?.ok) return null;
  const body = (await answer?.json().catch(() => null)) as { error?: string } | null;
  return body?.error ?? "server_error";
}
