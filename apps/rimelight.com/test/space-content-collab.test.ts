import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LoroDoc } from "#loro";
import { describe, expect, it } from "vite-plus/test";
import {
  catchUp,
  configure,
  exportPage,
  forkDraft,
  importPage,
  matchPage,
  mergeDraft,
  normalizePage,
} from "../src/space/content/collab/index.ts";

const fixturesDir = `${resolve(dirname(fileURLToPath(import.meta.url)), "fixtures/content")}/`;
const fixtureFiles = readdirSync(fixturesDir).filter((name) => name.endsWith(".page.json"));

function readFixture(name: string): any {
  return JSON.parse(readFileSync(`${fixturesDir}${name}`, "utf8"));
}

function basePage(): any {
  return {
    meta: { slug: "home", type: "page", title: { en: "Home" } },
    content: {
      blocks: [
        {
          id: "00000000-0000-4000-8000-000000000001",
          type: "ParagraphBlock",
          props: { text: [{ type: "text", text: "Hello", marks: ["bold"] }] },
        },
      ],
      properties: {},
    },
  };
}

describe("collab: fixtures", () => {
  it("finds the page fixtures", () => {
    expect(fixtureFiles.length).toBeGreaterThan(0);
  });

  for (const name of fixtureFiles) {
    it(`round-trips ${name}`, () => {
      const x = readFixture(name);
      expect(normalizePage(x)).toEqual(x);
      expect(exportPage(importPage(x))).toEqual(normalizePage(x));
    });
  }
});

describe("collab: normal form", () => {
  it("merges adjacent equal text, drops empty nodes, and keeps unknown blocks", () => {
    const x = {
      meta: { slug: "p", type: "page", title: { en: "P", "pt-BR": "P" } },
      content: {
        blocks: [
          {
            id: "b1",
            type: "ParagraphBlock",
            props: {
              text: [
                { type: "text", text: "a", marks: ["italic", "bold"] },
                { type: "text", text: "" },
                { type: "text", text: "b", marks: ["bold", "italic"] },
                {
                  type: "mention",
                  entryId: "e",
                  collection: "c",
                  slug: "s",
                  color: "red",
                  href: "/x",
                },
                { type: "mention", entryId: "e", collection: "c", slug: "s", color: "blue" },
              ],
            },
          },
          { id: "b2", type: "SomethingNew", props: { anything: { nested: true } }, children: [] },
        ],
        properties: { featured: true },
      },
    };
    const normal = normalizePage(x);
    expect(normal.content.blocks[0]?.props.text).toEqual([
      { type: "text", text: "ab", marks: ["bold", "italic"] },
      { type: "mention", entryId: "e", collection: "c", slug: "s" },
    ]);
    expect(normal.content.blocks[1]).toEqual({
      id: "b2",
      type: "SomethingNew",
      props: { anything: { nested: true } },
    });
    expect(exportPage(importPage(x))).toEqual(normal);
  });

  it("stores an invalid rich prop as plain JSON and keeps {} as a plain value", () => {
    const x = {
      meta: { slug: "p", type: "page", title: { en: "P" } },
      content: {
        blocks: [{ id: "b1", type: "ParagraphBlock", props: { text: { nope: 1 } } }],
        properties: { empty: {} },
      },
    };
    expect(exportPage(importPage(x))).toEqual(normalizePage(x));
  });
});

describe("collab: drafts", () => {
  it("edits a draft and merges it into main", () => {
    const main = importPage(basePage());
    const draft = forkDraft(main);
    draft.getMap("meta").set("slug", "draft-slug");
    draft.commit();
    expect(exportPage(main).meta["slug"]).toBe("home");
    mergeDraft(main, draft);
    expect(exportPage(main).meta["slug"]).toBe("draft-slug");
  });

  it("merges two concurrent drafts", () => {
    const main = importPage(basePage());
    const a = forkDraft(main);
    const b = forkDraft(main);
    a.getMap("meta").set("templateVersion", 2);
    a.commit();
    b.getMap("meta").set("tags", [{ en: "news" }]);
    b.commit();
    mergeDraft(main, a);
    mergeDraft(main, b);
    const out = exportPage(main);
    expect(out.meta["templateVersion"]).toBe(2);
    expect(out.meta["tags"]).toEqual([{ en: "news" }]);
  });

  it("catches a draft up with main", () => {
    const main = importPage(basePage());
    const draft = forkDraft(main);
    main.getMap("meta").set("templateVersion", 7);
    main.commit();
    catchUp(draft, main);
    expect(exportPage(draft)).toEqual(exportPage(main));
    expect(exportPage(draft).meta["templateVersion"]).toBe(7);
  });
});

// Cross-language check (MAPPING.md section 4): Loro bytes written by either side export to the same JSON.
// `fixtures/content/loro/<name>.ts.bin` is written here and `<name>.rust.bin` by rimelight-rs's
// `rimelight_content` tests, each when RIMELIGHT_WRITE_LORO_FIXTURES=1; the files are copied between the
// two repos and committed.
describe("collab: Loro bytes from both languages", () => {
  const loroDir = `${fixturesDir}loro/`;
  const names = fixtureFiles.map((file) => file.replace(/\.page\.json$/, ""));

  it("export to the normal form of their fixture", () => {
    if (process.env["RIMELIGHT_WRITE_LORO_FIXTURES"] === "1") {
      mkdirSync(loroDir, { recursive: true });
      for (const name of names) {
        const doc = importPage(readFixture(`${name}.page.json`));
        writeFileSync(`${loroDir}${name}.ts.bin`, doc.export({ mode: "snapshot" }));
      }
    }
    let checked = 0;
    for (const name of names) {
      for (const side of ["rust", "ts"]) {
        const path = `${loroDir}${name}.${side}.bin`;
        if (!existsSync(path)) continue;
        const doc = new LoroDoc();
        configure(doc);
        doc.import(new Uint8Array(readFileSync(path)));
        expect(exportPage(doc), `${name} from ${side} bytes`).toEqual(
          normalizePage(readFixture(`${name}.page.json`)),
        );
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("collab: matching a page", () => {
  const text = (en: string) => ({ text: { en: [{ type: "text", text: en }] } });
  const block = (id: string, en: string, children?: any[]) => ({
    id,
    type: "ParagraphBlock",
    props: text(en),
    ...(children && { children }),
  });
  const page = (blocks: any[], title: Record<string, string> = { en: "Page" }) => ({
    meta: { title },
    content: { blocks, properties: {} },
  });

  it("turns any fixture into any other", () => {
    for (const from of fixtureFiles) {
      for (const to of fixtureFiles) {
        const [doc, wanted] = [importPage(readFixture(from)), readFixture(to)];
        matchPage(doc, wanted);
        expect(exportPage(doc).content["blocks"], `${from} to ${to}`).toEqual(
          normalizePage(wanted).content.blocks,
        );
        expect(exportPage(doc).meta["title"]).toEqual(wanted.meta.title);
      }
    }
  });

  it("moves blocks in and out of each other", () => {
    const doc = importPage(page([block("a", "A", [block("b", "B")]), block("c", "C")]));
    const wanted = page([block("b", "B", [block("c", "C"), block("a", "A")]), block("d", "D")]);
    matchPage(doc, wanted);
    expect(exportPage(doc).content["blocks"]).toEqual(wanted.content.blocks);
  });

  it("changes nothing when it already is that page", () => {
    for (const name of fixtureFiles) {
      const doc = importPage(readFixture(name));
      const before = doc.frontiers();
      matchPage(doc, readFixture(name));
      expect(doc.frontiers(), name).toEqual(before);
    }
  });

  it("keeps what someone else writes at the same time", () => {
    const start = page([block("a", "A"), block("b", "B"), block("c", "C")], { en: "Page" });
    const room = importPage(start);
    const outside = forkDraft(room);
    // In the room: a new title and another text for the last block.
    matchPage(room, page([block("a", "A"), block("b", "B"), block("c", "C2")], { en: "Page 2" }));
    // Outside it: the first block goes, the second changes, and there is a new one.
    matchPage(outside, page([block("b", "B2"), block("c", "C"), block("d", "D")], { en: "Page" }));
    mergeDraft(room, outside);
    expect(exportPage(room)).toEqual({
      meta: { title: { en: "Page 2" } },
      content: {
        blocks: [block("b", "B2"), block("c", "C2"), block("d", "D")],
        properties: {},
      },
    });
  });
});
