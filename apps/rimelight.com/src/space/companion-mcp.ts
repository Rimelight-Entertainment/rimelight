/**
 * The companion's tools for decks and guides, over the same routes as the app. They take cards and things of the game by name,
 * work out deck codes, and change only what they are given. The plain routes are in mcp-tools.ts.
 */
import {
  byCost,
  CARD_KINDS,
  curveOf,
  type DeckCards,
  differences,
  fold,
  follow,
  fromCode,
  type Library,
  linesOf,
  type Pack,
  readLibrary,
  type Snapshot,
  toCode,
  totalOf,
  withCard,
} from "#content/decks.ts";
import {
  arr,
  McpToolError,
  type McpTool,
  requireString,
  schema,
  str,
} from "./content/content-mcp-logic.ts";
import { type GuideBlock, TAGS, TALES, TOPICS, VISIBILITIES } from "./player-builds-logic.ts";

/** Calls a route as the player. Throws a McpToolError when it refuses. */
export type Ask = (route: string, json?: unknown) => Promise<any>;

const GAME = "/game/grand-tale";
const choice = (values: readonly string[], description: string) => ({
  type: "string",
  enum: values,
  description,
});
const LANGUAGE = choice(["en", "pt-BR", "es"], "The language of the names. en when left out");
const VISIBILITY = choice(
  VISIBILITIES,
  "me: only the player sees it, as a draft. link: whoever has the link. everyone: published for all players. me when left out. Ask the player before you use the others",
);
const CARDS = {
  ...arr("The cards: [{ card: its name or id, count: 1 to 99 }]"),
  items: {
    type: "object",
    properties: { card: { type: "string" }, count: { type: "integer" } },
    required: ["card", "count"],
  },
};
const DECK = {
  name: str("Its name, at most 60 characters"),
  hero: str("The hero card, by name or id. Empty for none"),
  cards: CARDS,
  notes: str("How to play it"),
  tags: { type: "array", items: { type: "string", enum: TAGS }, description: "What it is like" },
};
const GUIDE = {
  name: str("Its title, at most 60 characters"),
  tale: choice(TALES, "The game mode it is about"),
  topic: choice(TOPICS, "What it is about"),
  summary: str("One line, at most 200 characters"),
  blocks: arr(
    "The guide: { type: heading or text, text }, { type: list, numbered, items }, { type: picture, picture: hash from add_guide_picture, text }, { type: video, video: YouTube id, text } or { type: deck, address }. In a text, **bold**, *italic*, and [[Copper Ore]] for something of the game, by name or id",
  ),
};
const ADDRESS = str("Its address, the last part of its link");

const wrong = (message: string): never => {
  throw new McpToolError(422, message);
};

/** Finds something by its id or its name. The name of two things isn't enough. */
function find<T extends { id: string; name: string }>(
  all: Map<string, T>,
  asked: unknown,
  what: string,
): T {
  const text = String(asked).trim();
  const byId = all.get(text);
  if (byId) return byId;
  const named = [...all.values()].filter((one) => fold(one.name) === fold(text));
  if (named.length > 1) {
    return wrong(
      `${what} ${text}: there are ${named.length}. Use an id: ${named.map((one) => one.id).join(", ")}`,
    );
  }
  return named[0] ?? wrong(`There is no ${what} ${text}.`);
}

/** The cards of a deck by id, from what an agent wrote. */
export function readCards(given: unknown, library: Library): Record<string, number> {
  if (!Array.isArray(given)) return wrong("cards: a list of { card, count }");
  let deck: DeckCards = { hero: null, cards: {} };
  for (const one of given as { card?: unknown; count?: unknown }[]) {
    const card = find(library.cards, one?.card, "card");
    if (!Number.isInteger(one.count) || Number(one.count) < 1) wrong(`${card.name}: not a count`);
    if (card.retired) wrong(`${card.name} isn't in the game any more.`);
    deck = withCard(deck, card.id, Number(one.count));
  }
  return deck.cards;
}

/** The blocks of a guide, with the names between [[ ]] as ids. */
export function readBlocks(given: unknown, library: Library): GuideBlock[] {
  if (!Array.isArray(given)) return wrong("blocks: a list");
  const ids = (text: string) =>
    text.replace(
      /\[\[([^\]]+)\]\]/g,
      (_, name: string) => `[[${find(library.pages, name, "page").id}]]`,
    );
  return (given as Record<string, unknown>[]).map((block) => ({
    ...block,
    ...(typeof block?.["text"] === "string" ? { text: ids(block["text"]) } : {}),
    ...(Array.isArray(block?.["items"])
      ? { items: block["items"].map((item) => ids(String(item))) }
      : {}),
  })) as GuideBlock[];
}

const cardOut = (id: string, library: Library) => {
  const card = library.cards.get(id);
  return card ? { id, name: card.name } : { id, name: null, gone: true };
};

/** A deck as an agent reads it. */
export function deckOut(deck: DeckCards & { name: string }, library: Library) {
  const lines = linesOf(deck, library);
  return {
    name: deck.name,
    hero: deck.hero === null ? null : cardOut(deck.hero, library),
    cards: lines.map(({ card, count }) => ({
      id: card.id,
      name: card.name,
      kind: card.kind,
      cost: card.cost,
      count,
      ...(card.retired ? { gone: true } : {}),
    })),
    unknown_cards: Object.keys(deck.cards).filter((id) => !library.cards.has(id)),
    total: totalOf(deck),
    curve: curveOf(lines),
    code: toCode(deck, library),
  };
}

type Post = Snapshot & {
  kind: string;
  mine: boolean;
  tags: string[];
  visibility: string;
  original: string | null;
  original_seen: (Snapshot & { revision: number }) | null;
  tale: string;
  summary: string;
  blocks: GuideBlock[];
};

/** The tools. `link` is the web address of a post. */
export const companionTools = (
  ask: Ask,
  link: (address: string) => string,
): (McpTool & { account: boolean })[] => {
  const library = async (language: unknown): Promise<Library> => {
    const [game, pack] = await Promise.all([ask(`GET ${GAME}`), ask(`GET ${GAME}/pack`)]);
    return readLibrary(
      pack as Pack,
      String(game.version),
      typeof language === "string" ? language : "en",
    );
  };
  const post = async (args: any, kind: "deck" | "guide"): Promise<Post> => {
    const address = encodeURIComponent(requireString(args, "address"));
    const found = (await ask(`GET ${GAME}/builds/${address}`)) as Post;
    return found.kind === kind ? found : wrong(`That is a ${found.kind}.`);
  };
  const own = async (args: any, kind: "deck" | "guide"): Promise<Post> => {
    const found = await post(args, kind);
    return found.mine
      ? found
      : wrong("It isn't the player's own. copy_deck makes a copy of a deck.");
  };
  const saved = (address: string, visibility: unknown) => ({
    address,
    visibility,
    link: link(address),
  });
  const send = async (body: Record<string, unknown>) => {
    const { address } = await ask(`POST ${GAME}/builds`, body);
    return saved(String(address), body["visibility"]);
  };
  const change = async (args: any, body: Record<string, unknown>) => {
    const address = requireString(args, "address");
    await ask(`PUT ${GAME}/builds/${encodeURIComponent(address)}`, body);
    return saved(address, body["visibility"]);
  };
  const heroOf = (given: unknown, known: Library): string | null =>
    given === undefined || given === null || given === ""
      ? null
      : find(known.cards, given, "card").id;
  const tool = (
    name: string,
    description: string,
    inputSchema: McpTool["inputSchema"],
    account: boolean,
    run: (args: any) => Promise<unknown>,
  ) => ({
    name,
    description,
    inputSchema,
    account,
    annotations: {
      readOnlyHint: !/^(create|update|copy|take)_/.test(name),
      destructiveHint: false,
    },
    run: (_ctx: unknown, args: any) => run(args),
  });
  /** What the original of a copy has changed since the player last looked. */
  const news = async (args: any) => {
    const mine = await own(args, "deck");
    if (!mine.original || !mine.original_seen)
      return wrong("It isn't a copy, or its original is gone.");
    const now = (await ask(`GET ${GAME}/builds/${mine.original}`)) as Post;
    return { mine, was: mine.original_seen, now };
  };

  return [
    tool(
      "list_cards",
      "The Tale C cards a deck can have, by cost.",
      schema({
        kind: choice(CARD_KINDS, "Only this kind"),
        q: str("Part of the name"),
        language: LANGUAGE,
      }),
      false,
      async (args) => {
        const { version, cards } = await library(args.language);
        const words = fold(String(args.q ?? ""));
        return {
          version,
          cards: [...cards.values()]
            .filter((card) => !card.retired && (!args.kind || card.kind === args.kind))
            .filter((card) => fold(card.name).includes(words))
            .sort(byCost)
            .map(({ id, name, kind, cost, address }) => ({ id, name, kind, cost, page: address })),
        };
      },
    ),
    tool(
      "make_deck_code",
      "Work out a deck without saving it: how many cards of each cost, and the code that opens it in the companion.",
      schema({ name: DECK.name, hero: DECK.hero, cards: CARDS, language: LANGUAGE }, [
        "name",
        "cards",
      ]),
      false,
      async (args) => {
        const known = await library(args.language);
        return deckOut(
          {
            name: requireString(args, "name"),
            hero: heroOf(args.hero, known),
            cards: readCards(args.cards, known),
          },
          known,
        );
      },
    ),
    tool(
      "read_deck_code",
      "What is in a deck code (TC1-…).",
      schema({ code: str("The code"), language: LANGUAGE }, ["code"]),
      false,
      async (args) => {
        const known = await library(args.language);
        const deck = fromCode(requireString(args, "code"), known);
        if (deck === "not-a-code") return wrong("That isn't a deck code.");
        if (deck === "broken") return wrong("The code has a wrong or missing letter.");
        if (deck === "unknown") return wrong("The code has a card the game doesn't have.");
        return deckOut(deck, known);
      },
    ),
    tool(
      "create_deck",
      "Save a deck to the player's account. It shows in the companion and on the website.",
      schema({ ...DECK, visibility: VISIBILITY }, ["name", "cards"]),
      true,
      async (args) => {
        const known = await library("en");
        const deck = { hero: heroOf(args.hero, known), cards: readCards(args.cards, known) };
        const name = requireString(args, "name");
        const made = await send({
          kind: "deck",
          name,
          ...deck,
          notes: args.notes ?? "",
          tags: args.tags ?? [],
          version: known.version,
          visibility: args.visibility ?? "me",
        });
        return { ...made, ...deckOut({ name, ...deck }, known) };
      },
    ),
    tool(
      "update_deck",
      "Change the player's own deck. What isn't given stays.",
      schema({ address: ADDRESS, ...DECK, visibility: VISIBILITY }, ["address"]),
      true,
      async (args) => {
        const [known, was] = await Promise.all([library("en"), own(args, "deck")]);
        return change(args, {
          name: args.name ?? was.name,
          hero: args.hero === undefined ? was.hero : heroOf(args.hero, known),
          cards: args.cards === undefined ? was.cards : readCards(args.cards, known),
          notes: args.notes ?? was.notes,
          tags: args.tags ?? was.tags,
          version: known.version,
          visibility: args.visibility ?? was.visibility,
        });
      },
    ),
    tool(
      "copy_deck",
      "Make the player's own private copy of someone's deck. It remembers its original.",
      schema({ address: ADDRESS, name: str("A name of its own") }, ["address"]),
      true,
      async (args) => {
        const [known, was] = await Promise.all([library("en"), post(args, "deck")]);
        return send({
          kind: "deck",
          name: args.name ?? was.name,
          hero: was.hero,
          cards: was.cards,
          notes: was.notes,
          tags: was.tags,
          version: known.version,
          visibility: "me",
          original: requireString(args, "address"),
        });
      },
    ),
    tool(
      "get_original_changes",
      "What changed in the original of the player's copy since they last looked.",
      schema({ address: ADDRESS, language: LANGUAGE }, ["address"]),
      true,
      async (args) => {
        const [known, { mine, was, now }] = await Promise.all([library(args.language), news(args)]);
        const named = (id: string | null) => (id === null ? null : cardOut(id, known));
        return {
          original: mine.original,
          changes: differences(was, now).map((one) => {
            if (one.what === "hero") {
              return { what: "hero", before: named(one.before), now: named(one.now) };
            }
            if (one.what === "card") {
              return { what: "card", card: named(one.id), before: one.before, now: one.now };
            }
            return { what: one.what, before: was[one.what], now: now[one.what] };
          }),
        };
      },
    ),
    tool(
      "take_original_changes",
      "Bring what changed in the original into the player's copy. What the player changed stays.",
      schema({ address: ADDRESS }, ["address"]),
      true,
      async (args) => {
        const [known, { mine, was, now }] = await Promise.all([library("en"), news(args)]);
        const next = follow(mine, was, now);
        return change(args, {
          name: next.name,
          hero: next.hero,
          cards: next.cards,
          notes: next.notes,
          tags: mine.tags,
          version: known.version,
          visibility: mine.visibility,
          seen: true,
        });
      },
    ),
    tool(
      "create_guide",
      "Save a guide to the player's account.",
      schema({ ...GUIDE, visibility: VISIBILITY }, Object.keys(GUIDE)),
      true,
      async (args) => {
        const known = await library("en");
        return send({
          kind: "guide",
          name: args.name,
          tale: args.tale,
          tags: [args.topic],
          summary: args.summary,
          blocks: readBlocks(args.blocks, known),
          version: known.version,
          visibility: args.visibility ?? "me",
        });
      },
    ),
    tool(
      "update_guide",
      "Change the player's own guide. What isn't given stays. `blocks` is the whole text.",
      schema({ address: ADDRESS, ...GUIDE, visibility: VISIBILITY }, ["address"]),
      true,
      async (args) => {
        const [known, was] = await Promise.all([library("en"), own(args, "guide")]);
        return change(args, {
          name: args.name ?? was.name,
          tale: args.tale ?? was.tale,
          tags: args.topic === undefined ? was.tags : [args.topic],
          summary: args.summary ?? was.summary,
          blocks: args.blocks === undefined ? was.blocks : readBlocks(args.blocks, known),
          version: known.version,
          visibility: args.visibility ?? was.visibility,
        });
      },
    ),
  ];
};
