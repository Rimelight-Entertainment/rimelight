/**
 * The guides of players. One is written as plain text with a few marks, and kept as blocks, as in Rimelight Companion
 * (companion_core, guides.rs):
 *
 * - `# Words` is a heading, `- words` and `1. words` are lists.
 * - `![words](picture)` is a picture, named by the hash of its bytes.
 * - A line with only a YouTube link is a video, and one with only the link of a shared deck is that deck. Words after a video's
 *   link are its caption.
 * - In a text, `**words**` is bold, `*words*` is italic, and `[[Name]]` is something of the game.
 */
import { ADDRESS, type GuideBlock, wordsOf } from "#space/player-builds-logic";
import { fold, type GamePage, type Library } from "./decks";

export type { GuideBlock };

/** How much of a picture's name the writer sees. */
const SHORT = 10;
const PICTURE = /^!\[(.*)\]\(([^()]*)\)$/;

/** The id of the YouTube video that a link leads to. */
export const videoIn = (link: string): string | null =>
  /^https:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/watch\?(?:[^#\s]*&)?v=)([\w-]{11})(?:[?&#/]|$)/.exec(
    link,
  )?.[1] ?? null;

/** The address in the link of something shared, or in the short part of one. */
export function addressIn(text: string): string | null {
  const last = /(?:^|\/b\/)([^/?#\s]+)\/?(?:[?#].*)?$/.exec(text.trim())?.[1];
  return last !== undefined && ADDRESS.test(last) ? last : null;
}

/** The kept text as blocks. */
export function toBlocks(text: string): GuideBlock[] {
  const out: GuideBlock[] = [];
  // Whether the line before belongs to the same text or list.
  let joined = false;
  for (const line of text.split("\n").map((line) => line.trim())) {
    const wasJoined = joined;
    joined = false;
    if (line === "") continue;
    if (line.startsWith("#")) {
      const words = line.replace(/^#+/, "").trim();
      if (words !== "") out.push({ type: "heading", text: words });
      continue;
    }
    const picture = PICTURE.exec(line);
    if (picture && /^[0-9a-f]{64}$/.test(picture[2]!)) {
      out.push({ type: "picture", picture: picture[2]!, text: picture[1]!.trim() });
      continue;
    }
    const space = line.indexOf(" ");
    const video = videoIn(space < 0 ? line : line.slice(0, space));
    if (video !== null) {
      out.push({ type: "video", video, text: space < 0 ? "" : line.slice(space).trim() });
      continue;
    }
    const address = line.includes("/b/") && space < 0 ? addressIn(line) : null;
    if (address !== null) {
      out.push({ type: "deck", address });
      continue;
    }
    joined = true;
    const last = out.at(-1);
    const item = /^(?:(-)|\d{1,3}\.)(?: (.*))?$/.exec(line);
    if (item && (item[2] !== undefined || item[1] === "-")) {
      const numbered = item[1] === undefined;
      const words = item[2]?.trim() ?? "";
      if (words === "") continue;
      if (wasJoined && last?.type === "list" && last.numbered === numbered) last.items.push(words);
      else out.push({ type: "list", numbered, items: [words] });
    } else if (wasJoined && last?.type === "text") {
      last.text += `\n${line}`;
    } else {
      out.push({ type: "text", text: line });
    }
  }
  return out;
}

/** Blocks as the text they are written as. */
export function toText(blocks: GuideBlock[]): string {
  const text = (block: GuideBlock): string => {
    switch (block.type) {
      case "heading":
        return `# ${block.text}`;
      case "text":
        return block.text;
      case "list":
        return block.items
          .map((item, i) => (block.numbered ? `${i + 1}. ${item}` : `- ${item}`))
          .join("\n");
      case "picture":
        return `![${block.text}](${block.picture})`;
      case "video":
        return `https://youtu.be/${block.video} ${block.text}`.trim();
      case "deck":
        return `https://rimelight.com/b/${block.address}`;
    }
  };
  return blocks.map(text).join("\n\n");
}

/* ---------- What the writer sees ---------- */

const mapMentions = (text: string, change: (inside: string) => string | null): string =>
  text.replace(/\[\[(.*?)\]\]/g, (whole, inside: string) => {
    const now = change(inside);
    return now === null ? whole : `[[${now}]]`;
  });

const mapPictures = (text: string, change: (name: string) => string): string =>
  text
    .split("\n")
    .map((line) => {
      const found = PICTURE.exec(line.trim());
      return found ? `![${found[1]}](${change(found[2]!)})` : line;
    })
    .join("\n");

const listOf = (page: GamePage): string => page.address.split("/")[0]!;
const named = (library: Library, name: string): GamePage[] =>
  [...library.pages.values()].filter((page) => !page.retired && fold(page.name) === fold(name));

/** How something is mentioned: its name, and the list it is in when something else has that name too. */
export const mentionOf = (library: Library, page: GamePage): string =>
  named(library, page.name).length > 1 ? `${page.name}|${listOf(page)}` : page.name;

/** The kept text with names in place of ids. */
export const toWriter = (text: string, library: Library): string =>
  mapPictures(
    mapMentions(text, (id) => {
      const page = library.pages.get(id);
      return page ? mentionOf(library, page) : null;
    }),
    (hash) => hash.slice(0, SHORT),
  );

/** What was typed as it is kept, with ids. `pictures` are the hashes of the pictures in this guide. */
export const fromWriter = (typed: string, library: Library, pictures: string[]): string =>
  mapPictures(
    mapMentions(typed, (words) => {
      const [name, list] = words.split("|").map((part) => part.trim());
      const hits = named(library, name!).filter((page) => !list || listOf(page) === list);
      // Two things with one name: the writer has to say which.
      return hits.length === 1 ? hits[0]!.id : null;
    }),
    (short) => pictures.find((hash) => short !== "" && hash.startsWith(short)) ?? short,
  );

export const pictureLine = (hash: string): string => `![](${hash.slice(0, SHORT)})`;

/** Whether every mention in the kept text is something of the game. */
export const mentionsKnown = (text: string, library: Library): boolean =>
  [...text.matchAll(/\[\[(.*?)\]\]/g)].every((found) => library.pages.has(found[1]!));

/** Around 200 words are read in a minute. */
export const minutesOf = (blocks: GuideBlock[]): number =>
  Math.max(1, Math.round(blocks.flatMap(wordsOf).join(" ").split(/\s+/).length / 200));

/* ---------- The text of a block ---------- */

export type Inline = string | { mark: "bold" | "italic"; inside: Inline[] } | { mention: string };

/** A mention, bold or italic. The marks are against the words, and close on the same line. */
const MARKS =
  /\[\[(.*?)\]\]|\*\*(?=\S)((?:(?!\*\*)[^\n])*?\S)\*\*(?!\*)|\*(?=[^\s*])((?:\*\*|[^*\n])*?(?:\*\*|[^\s*]))\*(?!\*)/;

/** The words of a block with what is bold, italic or a mention. */
export function inlineOf(text: string): Inline[] {
  const out: Inline[] = [];
  const plain = (words: string): void => {
    if (words === "") return;
    const last = out.at(-1);
    if (typeof last === "string") out[out.length - 1] = last + words;
    else out.push(words);
  };
  let rest = text;
  for (;;) {
    const found = MARKS.exec(rest);
    if (!found) break;
    plain(rest.slice(0, found.index));
    const [, mention, bold, italic] = found;
    if (mention !== undefined) out.push({ mention });
    else if (bold !== undefined) out.push({ mark: "bold", inside: inlineOf(bold) });
    else out.push({ mark: "italic", inside: inlineOf(italic!) });
    rest = rest.slice(found.index + found[0].length);
  }
  plain(rest);
  return out;
}

/* ---------- The buttons of the writer ---------- */

export type Placed = { text: string; from: number; to: number };

/** Does what a button says to the selection. `words` is what goes in: a name for `mention`, a whole line for `line`. */
export function place(
  text: string,
  from: number,
  to: number,
  tool: "bold" | "italic" | "heading" | "list" | "mention" | "line",
  words = "",
): Placed {
  const [before, chosen, after] = [text.slice(0, from), text.slice(from, to), text.slice(to)];
  if (tool === "bold" || tool === "italic") {
    const mark = tool === "bold" ? "**" : "*";
    const start = from + mark.length;
    const placed = `${before}${mark}${chosen}${mark}${after}`;
    return { text: placed, from: start, to: start + chosen.length };
  }
  if (tool === "heading" || tool === "list") {
    const mark = tool === "heading" ? "# " : "- ";
    const line = before.lastIndexOf("\n") + 1;
    const next = after.indexOf("\n");
    const stop = to + (next < 0 ? after.length : next);
    const marked = text
      .slice(line, stop)
      .split("\n")
      .map((row) => (row.startsWith(mark) ? row.slice(mark.length) : mark + row))
      .join("\n");
    const end = line + marked.length;
    return { text: text.slice(0, line) + marked + text.slice(stop), from: end, to: end };
  }
  if (tool === "mention") {
    const mention = `[[${words}]]`;
    const end = from + mention.length;
    return { text: before + mention + after, from: end, to: end };
  }
  // A line of its own after the one the caret is in.
  const next = after.indexOf("\n");
  const stop = to + (next < 0 ? after.length : next);
  const above = text.slice(0, stop).trimEnd();
  const below = text.slice(stop).trimStart();
  const start = above === "" ? words : `${above}\n\n${words}`;
  const placed = `${start}\n\n${below}`;
  return { text: placed, from: start.length + 2, to: start.length + 2 };
}
