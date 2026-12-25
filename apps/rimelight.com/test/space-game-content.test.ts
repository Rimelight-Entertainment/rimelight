import { describe, expect, it } from "vite-plus/test";
import {
  bodyProblem,
  hiddenIn,
  identityOf,
  imageType,
  nextVersion,
  notesIn,
  releaseName,
  rightsOf,
  rulesOfPack,
  searchQuery,
  sha256Hex,
  typeFacts,
  withHidden,
  withoutHidden,
} from "../src/space/game-content-logic.ts";
import {
  canonicalJson,
  type Contents,
  type ContentType,
  pageOf,
  pageText,
  readFields,
  withPage,
  writeFields,
} from "../src/space/game-content-values.ts";

const hashOf = (text: string) => sha256Hex(new TextEncoder().encode(text));

describe("game content", () => {
  it("accepts contents only with the hash of their exact bytes", async () => {
    const body = '{"name":"Maçã"}';
    expect(await bodyProblem(body, await hashOf(body))).toBeNull();
    expect(await bodyProblem(`${body} `, await hashOf(body))).toMatch(/hash/);
    expect(await bodyProblem(undefined, "")).toMatch(/missing/);
  });

  it("knows a picture by its bytes, not its name", () => {
    const bytes = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0));
    expect(imageType(bytes("\x89PNG\r\n\x1a\n...."))).toBe("image/png");
    expect(imageType(bytes("\xff\xd8\xff\xe0"))).toBe("image/jpeg");
    expect(imageType(bytes("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(imageType(bytes("RIFF1234WAVE"))).toBeNull();
    expect(imageType(bytes("<svg onload=alert(1)>"))).toBeNull();
    expect(imageType(new Uint8Array())).toBeNull();
  });

  it("reads who a record claims to be", () => {
    const record = { id: "a", type: "b", key: "fruit.apple", code: 7, values: {} };
    expect(identityOf(JSON.stringify(record))).toEqual({
      id: "a",
      type: "b",
      key: "fruit.apple",
      code: 7,
    });
    expect(identityOf("null")).toBeNull();
    expect(identityOf('{"id":1}')).toBeNull();
    expect(identityOf("{")).toBeNull();
  });

  it("reads the range of player codes from a type", () => {
    const type = { id: "a", name: "Fruit", key: "fruit", codes: { from: 1, to: 9 } };
    expect(typeFacts(JSON.stringify(type), "a")).toEqual({
      name: "Fruit",
      key: "fruit",
      codes: { from: 1, to: 9 },
      preview: false,
      page: null,
    });
    expect(typeFacts('{"id":"a","name":"Gate","class":"variant"}', "a")).toEqual({
      name: "Gate",
      key: "",
      codes: null,
      preview: false,
      page: null,
    });
    expect(typeFacts(JSON.stringify(type), "b")).toBeNull();
    expect(typeFacts(JSON.stringify({ ...type, codes: { from: "1" } }), "a")).toBeNull();
  });

  it("gives each role its own rights, and everyone else only reading", () => {
    const rights = (...roles: string[]) => [...rightsOf(roles)].sort();
    expect(rights("hr", "constructor")).toEqual([]);
    expect(rights("game_editor")).toEqual(["edit"]);
    expect(rights("game_schema_editor")).toEqual(["edit", "types"]);
    expect(rights("game_reviewer", "release_manager")).toEqual(["approve", "release"]);
    expect(rights("game_see_all")).toEqual(["all"]);
    expect(rights("admin")).toEqual(["all", "approve", "edit", "moderate", "release", "types"]);
  });

  describe("role limits", () => {
    const item = (id: string, value: unknown, more = {}) => ({ id, value, ...more });
    const writers = { mark: "internal", roles: ["writer"] };
    const whole = canonicalJson({
      id: "r",
      key: "story.open",
      values: {
        name: "Once",
        notes: "The moon",
        parts: [
          item("a", { text: "A" }),
          item("b", { text: "Twist" }, writers),
          item("c", { inner: [item("d", 1), item("e", 2, writers)] }),
        ],
      },
      marks: { notes: "internal" },
      limits: { notes: ["writer", "lead"] },
    });
    const hidden = hiddenIn(whole, ["game_editor"]);
    const seen = () => JSON.parse(withoutHidden(whole, hidden)!);
    const save = (change: (record: any) => void) => {
      const record = seen();
      change(record);
      const saved = withHidden(whole, canonicalJson(record), hidden);
      return saved === null ? null : JSON.parse(saved);
    };

    it("leaves out what a person has no role for", () => {
      expect([...hidden].sort()).toEqual(["b", "e", "notes"]);
      expect([...hiddenIn(whole, ["writer"])]).toEqual([]);
      expect([...hiddenIn(whole, ["lead"])].sort()).toEqual(["b", "e"]);
      expect(JSON.stringify(seen())).not.toMatch(/moon|Twist|"e"/);
      // The form can still say that there is something.
      expect(seen().limits).toEqual({ notes: ["writer", "lead"] });
      const record = canonicalJson({ id: "r", roles: ["writer"], values: {} });
      expect(withoutHidden(record, hiddenIn(record, []))).toBeNull();
    });

    it("keeps it when that person saves", () => {
      expect(withHidden(whole, canonicalJson(seen()), hidden)).toBe(whole);
      const saved = save((r) => {
        r.values.name = "Twice";
        r.values.parts = [r.values.parts[1], item("n", { text: "New" }), r.values.parts[0]];
        delete r.limits;
        delete r.marks;
        r.values.notes = "Overwritten";
      });
      expect(saved.values.name).toBe("Twice");
      expect(saved.values.parts.map((p: { id: string }) => p.id)).toEqual(["c", "n", "a", "b"]);
      expect(saved.values.parts[0].value.inner[1].id).toBe("e");
      expect(saved.values.notes).toBe("The moon");
      expect(saved.limits).toEqual({ notes: ["writer", "lead"] });
      expect(saved.marks).toEqual({ notes: "internal" });
    });

    it("covers the blocks of a page", () => {
      const block = (id: string, more = {}) => ({ id, type: "ParagraphBlock", props: {}, ...more });
      const page = canonicalJson({
        id: "r",
        key: "page.moon",
        values: { text: [block("x"), block("y", { allowedRoles: ["writer"] }), block("z")] },
      });
      const ids = hiddenIn(page, ["game_editor"]);
      expect([...ids]).toEqual(["y"]);
      const shown = JSON.parse(withoutHidden(page, ids)!);
      expect(shown.values.text.map((b: { id: string }) => b.id)).toEqual(["x", "z"]);
      expect(withHidden(page, canonicalJson(shown), ids)).toBe(page);
      expect([...hiddenIn(page, ["writer"])]).toEqual([]);
    });

    it("refuses to remove what holds a hidden part", () => {
      expect(save((r) => r.values.parts.pop())).toBeNull();
      expect(save((r) => delete r.values.parts)).toBeNull();
      expect(save((r) => r.values.parts.shift())).not.toBeNull();
    });
  });

  it("reads the rules of a release from its rules pack", () => {
    const gate = { case: "balance" as const, currency: "gold", at_least: 3 };
    const rules = rulesOfPack({
      types: {
        Item: { a: { max_amount: 5 }, b: {} },
        Curve: { c: { first_level: 1, values: [10_000, 25_000] } },
        Hero: { h: {} },
        Facility: {
          f: { gold_per_tier: [0, 7], conditions_per_tier: [{}, { conditions: [gate] }] },
        },
        Expedition: { e: { facility: "f", reward_per_tier: [4], reward_currency: "gold" } },
        Research: { r: { blueprints_per_tier: [2], reward_currency: "blueprint" } },
      },
    });
    expect(rules.items).toEqual({ a: 5 });
    expect(rules.currencies).toEqual({});
    expect(rules.curves).toEqual({ c: { first: 1, values: [1, 2.5] } });
    expect([rules.heroes, rules.proficiencies]).toEqual([["h"], []]);
    expect(rules.facilities).toEqual({ f: { gold: [0, 7], blueprints: [], gates: [[], [gate]] } });
    expect(rules.runs["e"]).toMatchObject({ kind: "expedition", facility: "f", reward: [4] });
    expect(rules.runs["r"]).toMatchObject({ kind: "research", facility: null, reward: [2] });
  });

  it("numbers a release by how much it changes", () => {
    expect(nextVersion(null, "game")).toBe("0.1.0");
    expect(nextVersion("0.4.2", "text")).toBe("0.4.3");
    expect(nextVersion("0.4.9", "data")).toBe("0.4.10");
    expect(nextVersion("0.4.2", "game")).toBe("0.5.0");
    expect(nextVersion("0.4.2", "text", true)).toBe("1.0.0");
  });

  it("reads the name of a release", () => {
    expect(releaseName("dev-12")).toEqual({ dev: "12" });
    expect(releaseName("0.4.0")).toEqual({ version: "0.4.0", rc: null });
    expect(releaseName("0.4.0-rc.2")).toEqual({ version: "0.4.0", rc: 2 });
    for (const bad of ["", "dev-0", "0.4", "00.4.0", "0.4.0-rc.0", "0.4.0-rc.1-rc.2", "live"]) {
      expect(releaseName(bad), bad).toBeNull();
    }
  });
});

describe("game content by name", () => {
  const type: ContentType = {
    id: "t",
    name: "Fruit",
    class: "entity",
    label: "Fruit",
    field: [
      { id: "f1", name: "title", label: "Title", kind: "text", translated: true },
      { id: "f2", name: "weight", label: "Weight", kind: "decimal", places: 2 },
      {
        id: "f3",
        name: "taste",
        label: "Taste",
        kind: "enum",
        option: [{ id: "o1", name: "sour", label: "Sour" }],
      },
      { id: "f4", name: "tree", label: "Tree", kind: "ref", to: ["Tree"] },
      { id: "f5", name: "uses", label: "Uses", kind: "variant", shape: "Use", repeat: "list" },
      { id: "f6", name: "ripe", label: "Ripe", kind: "duration", repeat: "table" },
    ],
  };
  const use: ContentType = {
    id: "u",
    name: "Use",
    class: "variant",
    label: "Use",
    case: [
      {
        id: "c1",
        name: "juice",
        label: "Juice",
        field: [{ id: "m1", name: "cups", label: "Cups", kind: "integer" }],
      },
    ],
  };
  const names = { types: [type, use], keys: new Map([["r1", "tree.apple"]]) };
  const write = (given: Record<string, unknown>, old: unknown = {}) =>
    writeFields(names, type.field, given, old);

  it("stores by id what is given by name, and reads it back", () => {
    const given = {
      title: { en: "Apple" },
      weight: 1.15,
      taste: "sour",
      tree: "tree.apple",
      ripe: [1.5, 2],
    };
    const stored = write({ ...given, uses: [{ value: { case: "juice", cups: 3 } }] });
    expect(stored).toMatchObject({
      f1: { text: { en: "Apple" } },
      f2: 115,
      f3: "o1",
      f4: "r1",
      f5: [{ value: { case: "c1", values: { m1: 3 } } }],
      f6: [1500, 2000],
    });
    const read = readFields(names, type.field, stored) as { uses: { id: string }[] };
    expect(read).toMatchObject({ ...given, uses: [{ value: { case: "juice", cups: 3 } }] });
    expect(write(read, stored)).toEqual(stored);
  });

  it("keeps what isn't given, and an item's id and mark", () => {
    const old = {
      f2: 5,
      f5: [{ id: "i1", mark: "internal", value: { case: "c1", values: { m1: 3 } } }],
    };
    const next = write(
      { weight: null, uses: [{ id: "i1", value: { case: "juice", cups: 4 } }] },
      old,
    );
    expect(next).toEqual({
      f5: [{ id: "i1", mark: "internal", value: { case: "c1", values: { m1: 4 } } }],
    });
  });

  it("asks for translations to be checked when the English changes", () => {
    const old = { f1: { text: { en: "Apple", es: "Manzana", "pt-BR": "Maçã" } } };
    const next = write({ title: { en: "Red apple", es: "Manzana roja" } }, old);
    expect(next["f1"]).toEqual({
      text: { en: "Red apple", es: "Manzana roja", "pt-BR": "Maçã" },
      check: ["pt-BR"],
    });
  });

  it("refuses what can't be stored, and says why", () => {
    for (const [given, reason] of [
      [{ wight: 1 }, /no field wight/],
      [{ weight: 1.155 }, /2 decimal places/],
      [{ taste: "sweet" }, /one of sour/],
      [{ tree: "tree.pear" }, /no record tree\.pear/],
      [{ uses: [{ id: "x", value: { case: "juice" } }] }, /no item "x"/],
    ] as const) {
      expect(() => write(given)).toThrow(reason);
    }
  });

  it("writes the same text as the Rust core", () => {
    // The same case is in rimelight-native, packages/game_content/tests/release.rs.
    const value = { b: [1, -0, true, null], a: { z: 'Maçã "x"\n\u0001', A: "" } };
    expect(canonicalJson(value)).toBe(
      '{"a":{"A":"","z":"Maçã \\"x\\"\\n\\u0001"},"b":[1,0,true,null]}',
    );
    expect(() => canonicalJson({ a: 1.5 })).toThrow(/whole number/);
    // Ordered as their UTF-8 bytes: the last one is stored as two units that would sort before the one in the middle.
    expect(canonicalJson({ "\u{1F525}": 1, "\uFF21": 2, Ação: 3 })).toBe(
      '{"Ação":3,"\uFF21":2,"\u{1F525}":1}',
    );
  });
});

describe("the text of a game page", () => {
  const fields = { title: "t", summary: "s", blocks: "b" };
  const words = (text: string) => [{ type: "text", text }];
  const block = (n: number, text: string) => ({
    id: `00000000-0000-4000-8000-00000000000${n}`,
    type: "ParagraphBlock",
    props: { text: { en: words(text) } },
  });
  const record: Contents = {
    id: "r",
    type: "p",
    key: "page.moon",
    mark: "internal",
    values: {
      t: { text: { en: "Moon", es: "Luna" } },
      s: { text: { en: "A rock" } },
      e: "other",
      b: [block(1, "One"), block(2, "Two")],
    },
  };

  it("knows the fields of a page type", () => {
    const type = {
      id: "p",
      name: "Page",
      class: "page",
      field: [
        { id: "t", name: "title", kind: "text", translated: true },
        { id: "s", name: "summary", kind: "text", translated: true },
        { id: "b", name: "text", kind: "blocks" },
      ],
    };
    expect(typeFacts(JSON.stringify(type), "p")?.page).toEqual(fields);
    const plain = { ...type, field: type.field.slice(0, 2) };
    expect(typeFacts(JSON.stringify(plain), "p")?.page).toBeNull();
  });

  it("leaves the record as it is when nothing was written", () => {
    expect(canonicalJson(withPage(record, fields, pageOf(record, fields)))).toBe(
      canonicalJson(record),
    );
    const empty = { ...record, values: {} };
    expect(withPage(empty, fields, pageOf(empty, fields)).values).toEqual({});
  });

  it("marks translations when the English title changes, and drops empty text", () => {
    const page = pageOf(record, fields);
    page.meta = { title: { en: "The Moon", es: "Luna" }, description: { en: "" } };
    page.content = { blocks: [] };
    expect(withPage(record, fields, page).values).toEqual({
      t: { text: { en: "The Moon", es: "Luna" }, check: ["es"] },
      e: "other",
    });
  });

  it("stores blocks in one form, each with its own id", () => {
    const one = block(1, "One");
    const [a, b, c] = pageText([
      one,
      { ...one, props: { size: 1.4 } },
      { type: "ParagraphBlock", children: [] },
    ]) as Record<string, any>[];
    expect(a).toEqual(one);
    expect(b!["id"]).not.toBe(one.id);
    expect(b!["props"]).toEqual({ size: 1 });
    expect(c).toEqual({ id: c!["id"], type: "ParagraphBlock", props: {} });
    expect(() => pageText("text")).toThrow(/list of blocks/);
    expect(() => pageText([{ props: {} }])).toThrow(/type/);
  });
});

describe("the wiki", () => {
  it("reads patch notes", () => {
    const id = "00000000-0000-4000-8000-000000000001";
    expect(notesIn({ text: { en: " Hi ", es: " " }, leave_out: [id, id] })).toEqual({
      text: { en: "Hi" },
      leave_out: [id],
    });
    expect(notesIn({ text: { english: "Hi" }, leave_out: [] })).toBeTypeOf("string");
    expect(notesIn({ text: {}, leave_out: ["apple"] })).toBeTypeOf("string");
  });

  it("searches without accents, and by the start of the last word", () => {
    expect(searchQuery("Poção de Vid")).toBe("'pocao' & 'de' & 'vid':*");
    // Nothing a person types is read as an operator.
    expect(searchQuery("a' | !b:*")).toBe("'a' & 'b':*");
    expect(searchQuery(" ?! ")).toBeNull();
  });
});
