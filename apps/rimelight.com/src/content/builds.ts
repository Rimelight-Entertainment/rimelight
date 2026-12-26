/** What players share: decks and guides, their authors, and the signed-in player's own. */
import { createSignal, onSettled } from "solid-js";
import { getCurrentLocale, getLocaleUrl } from "@rimelight/i18n";
import { type Library, type Pack, readLibrary, type Snapshot } from "./decks";
import type { GuideBlock } from "./guides";
import { BASE, read, wiki } from "./wiki";

export type Kind = "deck" | "guide";
export type Visibility = "everyone" | "link" | "me";

const PLAY = "/franchises/grand-tale";
/** The address on this site of a page for players, such as `decks`. */
export const playUrl = (path: string): string => getLocaleUrl(`${PLAY}/${path}`);
export const buildUrl = (address: string): string => getLocaleUrl(`/b/${address}`);
export const authorUrl = (name: string): string => playUrl(`authors/${encodeURIComponent(name)}`);
export const pictureUrl = (hash: string): string => `${BASE}/pictures/${hash}`;

export interface BuildRow {
  address: string;
  kind: Kind;
  name: string;
  /** Null for a player who left. */
  author: string | null;
  hero: string | null;
  cards: Record<string, number> | null;
  tale: string | null;
  summary: string | null;
  tags: string[];
  version: string;
  visibility: Visibility;
  revision: number;
  featured: boolean;
  removed: boolean;
  removed_reason: string | null;
  updated_at: string;
  /** The address of the deck it is a copy of. */
  original: string | null;
  mine: boolean;
  votes: number;
  followers: number;
  /** What the signed-in player did with it: vote, follow. */
  marks: string[];
}
export interface Build extends BuildRow {
  notes: string | null;
  blocks: GuideBlock[] | null;
  /** The original as the owner of this copy last looked at it. */
  original_seen: (Snapshot & { revision: number }) | null;
  /** What it uses of the game. Something without a page isn't in the game any more. */
  pages: { id: string; name: string; address: string; label: string }[];
}
export interface Author {
  name: string;
  about: string;
  followers: number;
  mark: "follow" | "block" | null;
  mine: boolean;
}
export interface Me {
  name: string | null;
  about: string;
  blocked: boolean;
}
export interface Mine {
  builds: BuildRow[];
  following: BuildRow[];
  authors: { name: string; mark: "follow" | "block" }[];
}
export type Filters = {
  kind: Kind;
  q?: string | undefined;
  hero?: string | undefined;
  tag?: string | undefined;
  tale?: string | undefined;
  author?: string | undefined;
  sort?: string | undefined;
};

/** Everything that fits, as many pages of the list as were asked for. Null when it can't be read. */
export async function listBuilds(
  filters: Filters,
  pages: number,
): Promise<{ builds: BuildRow[]; more: boolean } | null> {
  const asked = Object.entries(filters).filter((pair): pair is [string, string] => !!pair[1]);
  const answers = await Promise.all(
    Array.from({ length: pages }, (_, page) =>
      read<{ builds: BuildRow[]; more: boolean }>("/builds", {
        ...Object.fromEntries(asked),
        ...(page > 0 ? { skip: String(page * 30) } : {}),
      }),
    ),
  );
  const whole = answers.filter((answer) => answer !== null);
  if (whole.length === 0) return null;
  return { builds: whole.flatMap((answer) => answer.builds), more: whole.at(-1)!.more };
}

export const readBuild = (address: string): Promise<Build | null> =>
  read<Build>(`/builds/${encodeURIComponent(address)}`, { language: getCurrentLocale() });
export const readAuthor = (name: string): Promise<Author | null> =>
  read<Author>(`/authors/${encodeURIComponent(name)}`);

/** What came back, or the code of what went wrong. */
export type Answer<T> = { value: T } | { problem: string };

async function ask<T>(method: string, url: string, body?: unknown): Promise<Answer<T>> {
  const file = body instanceof Blob;
  const answer = await fetch(url, {
    method,
    ...(body !== undefined && !file ? { headers: { "Content-Type": "application/json" } } : {}),
    ...(body !== undefined ? { body: file ? body : JSON.stringify(body) } : {}),
  }).catch(() => null);
  const value = (await answer?.json().catch(() => null)) as (T & { error?: string }) | null;
  return answer?.ok && value ? { value } : { problem: value?.error ?? "server_error" };
}

/* ---------- Only in the browser, which has the session ---------- */

export const readMe = () => ask<Me>("GET", "/v1/player/me");
export const readMine = () => ask<Mine>("GET", `${BASE}/mine`);
export const saveProfile = (name: string, about: string) =>
  ask<Me>("PUT", "/v1/player/profile", { name, about });
export const deleteAccount = (builds: "delete" | "keep") =>
  ask<unknown>("DELETE", "/v1/player/me", { builds });

/** Shares something new, or changes what is at `address`. */
export const saveBuild = (address: string | null, build: Record<string, unknown>) =>
  address === null
    ? ask<{ address: string }>("POST", `${BASE}/builds`, build)
    : ask<{ address: string }>("PUT", `${BASE}/builds/${address}`, build);
export const deleteBuild = (address: string) => ask<unknown>("DELETE", `${BASE}/builds/${address}`);
export const markBuild = (address: string, mark: "vote" | "follow", on: boolean) =>
  ask<unknown>(on ? "PUT" : "DELETE", `${BASE}/builds/${address}/${mark}`);
export const markAuthor = (name: string, mark: "follow" | "block", on: boolean) =>
  ask<unknown>(on ? "PUT" : "DELETE", `${BASE}/authors/${encodeURIComponent(name)}/${mark}`);
export const reportBuild = (address: string, kind: string, text: string) =>
  ask<unknown>("POST", `${BASE}/builds/${address}/report`, { kind, text });

/** The longest side of a picture in a guide. */
const PICTURE_SIDE = 1600;

/**
 * Sends a picture for a guide. It is drawn again and made smaller first, so nothing hidden in the file goes with it, such as
 * where a photo was taken. Null when this browser can't read it.
 */
export async function sendPicture(
  file: File,
): Promise<Answer<{ hash: string; url: string }> | null> {
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) return null;
  const scale = Math.min(1, PICTURE_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  canvas.getContext("2d")?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.85));
  if (!blob) return null;
  const sum = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const hash = [...new Uint8Array(sum)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const sent = await ask<unknown>("PUT", pictureUrl(hash), blob);
  return "problem" in sent ? sent : { value: { hash, url: URL.createObjectURL(blob) } };
}

/** Where to sign in and come back to this page. */
export const signInHere = (): string =>
  `/api/auth/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`;

/**
 * The signed-in player: undefined until it is known, and null for a visitor. The server draws a page as a visitor sees it, so a
 * page reads what is the player's own again once this is there.
 */
export function createMe() {
  const [me, setMe] = createSignal<Me | null | undefined>(undefined);
  onSettled(() => {
    void readMe().then((answer) => setMe("value" in answer ? answer.value : null));
  });
  return [me, setMe] as const;
}

let libraryAsked: { language: string; library: Promise<Library | null> } | null = null;

/** The game's content in the reader's language. Null when it can't be read. */
export function readGame(): Promise<Library | null> {
  const language = getCurrentLocale();
  if (libraryAsked?.language !== language) {
    const library = fetch(`${BASE}/pack`)
      .then(async (answer) =>
        answer.ok
          ? readLibrary(
              (await answer.json()) as Pack,
              answer.headers.get("X-Game-Version") ?? "",
              language,
            )
          : null,
      )
      .catch(() => null);
    libraryAsked = { language, library };
    void library.then((found) => {
      if (found === null) libraryAsked = null;
    });
  }
  return libraryAsked.library;
}

/** Undefined until it is there. */
export function createGame() {
  const [game, setGame] = createSignal<Library | null | undefined>(undefined);
  onSettled(() => {
    void readGame().then((library) => setGame(library));
  });
  return game;
}

/** At most this many versions are looked through. */
const VERSIONS_MAX = 12;

/** The versions after `version` that changed one of these things, newest first. */
export async function changedSince(version: string, ids: string[]): Promise<string[]> {
  const releases = (await wiki.releases()) ?? [];
  const until = releases.findIndex((release) => release.version === version);
  const newer = releases.slice(0, until < 0 ? 0 : until).filter((release) => !release.first);
  const notes = await Promise.all(
    newer.slice(0, VERSIONS_MAX).map((release) => wiki.notes(release.version)),
  );
  return notes.flatMap((found) =>
    found?.changes.some((change) => ids.includes(change.id)) ? [found.version] : [],
  );
}

/* ---------- What isn't sent yet ---------- */

const DRAFT = "rimelight-draft:";

export function readDraft<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(DRAFT + key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

/** Keeps a draft in this browser. Null forgets it. */
export function keepDraft(key: string, draft: unknown): void {
  try {
    if (draft === null) localStorage.removeItem(DRAFT + key);
    else localStorage.setItem(DRAFT + key, JSON.stringify(draft));
  } catch {
    // A browser that keeps nothing: the page works, but a reload starts again.
  }
}
