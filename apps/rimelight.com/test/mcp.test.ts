import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vite-plus/test";
import { fromCode, type Library } from "../src/content/decks.ts";
import {
  type Ask,
  companionTools,
  deckOut,
  readBlocks,
  readCards,
} from "../src/space/companion-mcp.ts";
import { CONTENT_MCP_TOOLS } from "../src/space/content/content-mcp-logic.ts";
import {
  COMPANION_TOOLS,
  LEFT_OUT,
  metaOf,
  OWN_TOOLS,
  requestOf,
  type RouteTool,
  SPACE_TOOLS,
} from "../src/space/mcp-tools.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
/** A route without the names of its parameters, which differ. */
const shape = (route: string) => route.replace(/:\w+(\{[^}]*\})?/g, ":");

/** Every route in a file: `app.get("/path"`, also when a loop makes its path. */
function routesIn(text: string, prefix = ""): string[] {
  const found = [
    ...text.matchAll(/^ {0,4}\w+\.(get|post|put|patch|delete)\(\s*(["'`])(\/[^"'`]*)\2/gm),
  ].map((m) => `${m[1]!.toUpperCase()} ${prefix}${m[3]}`);
  return found.filter((route) => !route.includes("${"));
}

function everyRoute(): string[] {
  const folders = ["src/space", "src/space/content"];
  const files = folders.flatMap((folder) =>
    readdirSync(join(root, folder))
      .filter((file) => file.endsWith(".ts"))
      .map((file) => join(folder, file)),
  );
  const mounted: Record<string, string> = {
    "auth.ts": "/auth",
    "drive.ts": "/drive",
    "mail.ts": "/mail",
  };
  const own = files.flatMap((file) => {
    const name = file.split(/[\\/]/).at(-1)!;
    return name === "mcp.ts" ? [] : routesIn(read(file), mounted[name] ?? "");
  });
  const shared = (name: string, prefix: string) =>
    routesIn(read(`node_modules/@rimelight/${name}`), prefix);
  const looped = [
    ...["vote", "follow"].map((mark) => `/game/:title/builds/:address/${mark}`),
    ...["follow", "block"].map((mark) => `/game/:title/authors/:name/${mark}`),
  ].flatMap((path) => [`PUT ${path}`, `DELETE ${path}`]);
  const steps = ["approve", "test", "drop", "live"].map(
    (step) => `POST /game-content/:title/releases/:id/${step}`,
  );
  const maintenance = ["switch", "open", "cancel"].map(
    (step) => `POST /game-content/:title/maintenance/${step}`,
  );
  return [
    ...own,
    ...shared("mail/src/api/index.ts", "/mail"),
    ...shared("drive/src/api/index.ts", "/drive").map((route) =>
      route === "GET /drive/:driveId/:fid/:name" ? "GET /drive-public/:driveId/:fid/:name" : route,
    ),
    ...shared("audit/src/api.ts", "/admin"),
    ...looped,
    ...steps,
    ...maintenance,
  ];
}

const routeOf = (tool: RouteTool) => `${tool.method} ${tool.path}`;

describe("agent tools", () => {
  const routes = new Set(everyRoute().map(shape));
  const covered = new Set(
    [...SPACE_TOOLS, ...COMPANION_TOOLS]
      .map(routeOf)
      .concat(OWN_TOOLS, Object.keys(LEFT_OUT))
      .map(shape),
  );

  it("has a tool for every route of the apps, or says why not", () => {
    expect(routes.size).toBeGreaterThan(300);
    expect([...routes].filter((route) => !covered.has(route))).toEqual([]);
  });

  it("names only routes that exist", () => {
    expect([...covered].filter((route) => !routes.has(route))).toEqual([]);
  });

  it("doesn't give a route a tool and a reason not to have one", () => {
    const left = new Set(Object.keys(LEFT_OUT).map(shape));
    expect([...SPACE_TOOLS, ...COMPANION_TOOLS].filter((t) => left.has(shape(routeOf(t))))).toEqual(
      [],
    );
  });

  it("gives every tool its own name and a schema that fits", () => {
    const own = companionTools(
      async () => ({}),
      (address) => address,
    ).map((t) => t.name);
    for (const names of [
      [...SPACE_TOOLS.map((t) => t.name), ...CONTENT_MCP_TOOLS.map((t) => t.name)],
      [...COMPANION_TOOLS.map((t) => t.name), ...own],
    ]) {
      expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
    }
    for (const tool of [...SPACE_TOOLS, ...COMPANION_TOOLS]) {
      const { inputSchema, name } = metaOf(tool);
      expect(name).toMatch(/^[a-z_]{3,64}$/);
      for (const key of inputSchema.required ?? []) {
        expect(Object.keys(inputSchema.properties), name).toContain(key);
      }
      for (const value of Object.values(inputSchema.properties) as { enum?: string[] }[]) {
        // A misspelled kind would become a choice of one.
        if (value.enum) expect(value.enum.length > 1 || value.enum[0] === "1", name).toBe(true);
      }
    }
  });

  it("lets agents release, but not take the game away from players or change the log", () => {
    const paths = SPACE_TOOLS.map(routeOf);
    for (const step of ["approve", "test", "files", "live", "drop"]) {
      expect(paths).toContain(`POST /game-content/:game/releases/:release/${step}`);
    }
    expect(paths.join("\n")).not.toMatch(
      /restores|revoke|maintenance|POST \S+\/blocks|\/finish|\/public|audit\/purge|PUT \/admin\/audit/,
    );
  });
});

describe("requestOf", () => {
  const tool = (name: string) => [...SPACE_TOOLS, ...COMPANION_TOOLS].find((t) => t.name === name)!;

  it("puts each argument where the route reads it", () => {
    expect(requestOf(tool("list_issues"), { project: "EMB", q: "a & b" })).toEqual({
      method: "GET",
      path: "/projects/EMB/issues?q=a+%26+b",
      json: null,
    });
    expect(
      requestOf(tool("create_issue"), { project: "EMB", summary: "Fix it", tags: ["ui"] }),
    ).toEqual({
      method: "POST",
      path: "/projects/EMB/issues",
      json: { summary: "Fix it", tags: ["ui"] },
    });
    expect(
      requestOf(tool("purge_drive_items"), { drive: "org:org", files: ["f"], force: "1" }),
    ).toEqual({
      method: "DELETE",
      path: "/drive/drives/org%3Aorg/purge?force=1",
      json: { files: ["f"] },
    });
    expect(requestOf(tool("get_drive_references"), { uri: ["a", "b"] })).toMatchObject({
      path: "/drive/resolve?uri=a&uri=b",
    });
  });

  it("knows the game without being told", () => {
    expect(requestOf(tool("get_patch_notes"), { version: "0.1.0" })).toMatchObject({
      path: "/game/grand-tale/releases/0.1.0",
    });
  });

  it("refuses what doesn't belong to the route", () => {
    expect(requestOf(tool("get_issue"), {})).toBe("issue is required.");
    expect(requestOf(tool("get_issue"), { issue: ".." })).toBe("That isn't an id.");
    expect(requestOf(tool("get_issue"), { issue: "EMB-1/../x" })).toMatchObject({
      path: "/issues/EMB-1%2F..%2Fx",
    });
    expect(requestOf(tool("get_issue"), { issue: "EMB-1", nmae: 1 })).toBe(
      "There is no argument nmae.",
    );
  });
});

/* ---------- Decks and guides ---------- */

const QUEEN = "11111111-1111-4111-8111-111111111111";
const WOLF = "22222222-2222-4222-8222-222222222222";
const OLD = "33333333-3333-4333-8333-333333333333";
const pack = {
  wiki: {
    en: [
      {
        label: "Card",
        address: "cards",
        pages: [
          { id: QUEEN, name: "Éowen", address: "cards/eowen", label: "Card" },
          { id: WOLF, name: "Grey Wolf", address: "cards/grey-wolf", label: "Card" },
          { id: OLD, name: "Old Card", address: "cards/old", label: "Card" },
        ],
      },
    ],
  },
  types: {
    Card: {
      [QUEEN]: { code: 1, rules: { case: "hero" } },
      [WOLF]: { code: 2, rules: { case: "monster", mana_cost: 2 } },
      [OLD]: { code: 3, retired: true, rules: { case: "monster", mana_cost: 1 } },
    },
  },
};

/** The companion's tools with routes that answer from a list, and what was sent to them. */
function companion(answers: Record<string, unknown> = {}) {
  const sent: { route: string; json: any }[] = [];
  const ask: Ask = async (route, json) => {
    if (json !== undefined) sent.push({ route, json });
    if (route === "GET /game/grand-tale") return { version: "0.2.0" };
    if (route === "GET /game/grand-tale/pack") return pack;
    if (route === "POST /game/grand-tale/builds") return { address: "bcdfghjk", revision: 1 };
    return answers[route] ?? { ok: true };
  };
  const tools = companionTools(ask, (address) => `https://example.com/b/${address}`);
  const run = (name: string, args: object) =>
    tools.find((t) => t.name === name)!.run(null as never, args) as Promise<any>;
  return { sent, run };
}

describe("the companion's decks and guides", () => {
  it("saves a deck by the names of its cards, for the player alone", async () => {
    const { sent, run } = companion();
    const made = await run("create_deck", {
      name: "Pack",
      hero: "eowen",
      cards: [{ card: "grey wolf", count: 3 }],
    });
    expect(sent[0]!.json).toEqual({
      kind: "deck",
      name: "Pack",
      hero: QUEEN,
      cards: { [WOLF]: 3 },
      notes: "",
      tags: [],
      version: "0.2.0",
      visibility: "me",
    });
    expect(made).toMatchObject({
      link: "https://example.com/b/bcdfghjk",
      total: 3,
      curve: [{ cost: 2, count: 3 }],
    });
    const { cards } = await run("list_cards", {});
    expect(cards.map((card: { name: string }) => card.name)).toEqual(["Grey Wolf", "Éowen"]);
    expect(await run("read_deck_code", { code: made.code })).toMatchObject({
      name: "Pack",
      hero: { name: "Éowen" },
      cards: [{ name: "Grey Wolf", count: 3 }],
    });
  });

  it("refuses cards the game doesn't have", async () => {
    const { run, sent } = companion();
    const make = (card: string) => run("create_deck", { name: "x", cards: [{ card, count: 1 }] });
    await expect(make("Dragon")).rejects.toThrow("There is no card Dragon.");
    await expect(make("Old Card")).rejects.toThrow("isn't in the game any more");
    expect(sent).toEqual([]);
  });

  const mine = {
    kind: "deck",
    mine: true,
    name: "Mine",
    hero: QUEEN,
    cards: { [WOLF]: 2 },
    notes: "My notes",
    tags: ["fast"],
    visibility: "link",
    original: "zzzzzzzz",
    original_seen: { revision: 1, name: "Theirs", hero: QUEEN, cards: { [WOLF]: 1 }, notes: "" },
  };
  const theirs = { ...mine, mine: false, name: "Theirs", cards: { [WOLF]: 3 }, notes: "New" };
  const answers = {
    "GET /game/grand-tale/builds/bcdfghjk": mine,
    "GET /game/grand-tale/builds/zzzzzzzz": theirs,
  };

  it("changes only what it is given, and only the player's own", async () => {
    const { sent, run } = companion(answers);
    await run("update_deck", { address: "bcdfghjk", notes: "Better" });
    expect(sent[0]).toEqual({
      route: "PUT /game/grand-tale/builds/bcdfghjk",
      json: {
        name: "Mine",
        hero: QUEEN,
        cards: { [WOLF]: 2 },
        notes: "Better",
        tags: ["fast"],
        version: "0.2.0",
        visibility: "link",
      },
    });
    await expect(run("update_deck", { address: "zzzzzzzz", notes: "x" })).rejects.toThrow("own");
  });

  it("shows and takes what changed in the original of a copy", async () => {
    const { sent, run } = companion(answers);
    const { changes } = await run("get_original_changes", { address: "bcdfghjk" });
    expect(changes).toMatchObject([
      { what: "card", card: { name: "Grey Wolf" }, before: 1, now: 3 },
      { what: "notes", now: "New" },
    ]);
    await run("take_original_changes", { address: "bcdfghjk" });
    // Two more wolves, and the player's own notes.
    expect(sent[0]!.json).toMatchObject({ cards: { [WOLF]: 4 }, notes: "My notes", seen: true });
  });

  it("turns names in a guide into ids", async () => {
    const { sent, run } = companion();
    await run("create_guide", {
      name: "First hour",
      tale: "tale-c",
      topic: "beginner",
      summary: "Start here",
      blocks: [
        { type: "text", text: "Play [[Grey Wolf]] early." },
        { type: "list", numbered: true, items: [`Keep [[${QUEEN}]]`] },
      ],
    });
    expect(sent[0]!.json).toMatchObject({
      tags: ["beginner"],
      visibility: "me",
      blocks: [{ text: `Play [[${WOLF}]] early.` }, { items: [`Keep [[${QUEEN}]]`] }],
    });
  });

  it("reads and writes decks on their own", () => {
    const library: Library = { version: "1", pages: new Map(), cards: new Map() };
    expect(() => readCards([{ card: "x", count: 1 }], library)).toThrow("no card x");
    expect(() => readBlocks("text", library)).toThrow("a list");
    expect(deckOut({ name: "x", hero: null, cards: { [WOLF]: 1 } }, library)).toMatchObject({
      unknown_cards: [WOLF],
      code: null,
    });
    expect(fromCode("no", library)).toBe("not-a-code");
  });
});
