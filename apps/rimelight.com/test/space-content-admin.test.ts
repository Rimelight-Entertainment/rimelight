import { describe, expect, it } from "vite-plus/test";
import {
  parseCollectionBody,
  collectionInUseMessage,
  SLUG_RE,
} from "../src/space/content/content-collections-logic.ts";
import {
  parseTemplateBody,
  localizedText,
  templateCollectionFilter,
} from "../src/space/content/content-templates-logic.ts";
import { mediaKeyFromPath, rewriteLegacyMedia } from "../src/space/content/content-media-logic.ts";
import { validateScopeMove } from "../src/space/content/content-scope-logic.ts";

describe("scope move body", () => {
  const project = "7f3c2b1e-4d5a-4b6c-8d9e-0a1b2c3d4e5f";

  it("accepts a Company move with no scopeId", () => {
    expect(validateScopeMove({ scopeKind: "Company" })).toEqual({
      ok: true,
      kind: "Company",
      id: null,
    });
    expect(validateScopeMove({ scopeKind: "Company", scopeId: null })).toEqual({
      ok: true,
      kind: "Company",
      id: null,
    });
  });

  it("rejects a scopeId on a Company move", () => {
    expect(validateScopeMove({ scopeKind: "Company", scopeId: project }).ok).toBe(false);
  });

  it("requires a UUID scopeId for the other kinds and lower-cases it", () => {
    expect(validateScopeMove({ scopeKind: "Project", scopeId: project.toUpperCase() })).toEqual({
      ok: true,
      kind: "Project",
      id: project,
    });
    expect(validateScopeMove({ scopeKind: "Team" }).ok).toBe(false);
    expect(validateScopeMove({ scopeKind: "Department", scopeId: "not-a-uuid" }).ok).toBe(false);
  });

  it("rejects an unknown scope kind", () => {
    expect(validateScopeMove({ scopeKind: "Office", scopeId: project }).ok).toBe(false);
    expect(validateScopeMove({}).ok).toBe(false);
  });
});

describe("collection body", () => {
  it("validates a create and fills the defaults", () => {
    const parsed = parseCollectionBody({ slug: "news", label: "News" }, "create");
    expect(parsed).toEqual({
      ok: true,
      values: {
        slug: "news",
        name: { en: "News" },
        featuresPatch: { labelPlural: "News" },
        icon: "i-lucide-box",
        fieldSchema: { groups: {}, fields: {} },
      },
    });
  });

  it("keeps labelPlural in features and merges explicit features over it", () => {
    const parsed = parseCollectionBody(
      {
        slug: "docs",
        label: "Doc",
        labelPlural: "Docs",
        features: { comments: true },
        color: "#3b82f6",
      },
      "create",
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.values.featuresPatch).toEqual({ comments: true, labelPlural: "Docs" });
      expect(parsed.values.color).toBe("#3b82f6");
    }
  });

  it("rejects a bad slug, label or colour", () => {
    expect(parseCollectionBody({ slug: "Bad Slug", label: "x" }, "create").ok).toBe(false);
    expect(parseCollectionBody({ slug: "ok", label: "" }, "create").ok).toBe(false);
    expect(parseCollectionBody({ slug: "ok", label: "x", color: "red" }, "create").ok).toBe(false);
  });

  it("checks fields shape: a fields map is required, groups optional", () => {
    expect(
      parseCollectionBody({ slug: "a", label: "A", fields: { fields: [] } }, "create").ok,
    ).toBe(false);
    const ok = parseCollectionBody(
      { slug: "a", label: "A", fields: { fields: { title: {} } } },
      "create",
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.values.fieldSchema).toEqual({ groups: {}, fields: { title: {} } });
  });

  it("does not allow a slug change on update and needs one field", () => {
    expect(parseCollectionBody({ label: "Renamed" }, "update")).toEqual({
      ok: true,
      values: { name: { en: "Renamed" } },
    });
    expect(parseCollectionBody({}, "update").ok).toBe(false);
  });

  it("refuses a delete while pages exist", () => {
    expect(collectionInUseMessage(0)).toBeNull();
    expect(collectionInUseMessage(1)).toBe(
      "This collection has 1 page. Move or delete them first.",
    );
    expect(collectionInUseMessage(3)).toContain("3 pages");
  });

  it("uses the slug rule", () => {
    expect(SLUG_RE.test("a-b-1")).toBe(true);
    expect(SLUG_RE.test("-a")).toBe(false);
  });
});

describe("template body", () => {
  it("needs slug, title and collection on create", () => {
    const ok = parseTemplateBody({ slug: "t1", title: "Template", collection: "docs" }, "create");
    expect(ok).toEqual({
      ok: true,
      values: {
        slug: "t1",
        title: { en: "Template" },
        pageType: "docs",
        initialBlocks: [],
      },
    });
    expect(parseTemplateBody({ slug: "t1", title: "T" }, "create").ok).toBe(false);
    expect(parseTemplateBody({ title: "T", collection: "docs" }, "create").ok).toBe(false);
  });

  it("checks initialBlocks entries have a type", () => {
    expect(
      parseTemplateBody({ slug: "t", title: "T", collection: "c", initialBlocks: [{}] }, "create")
        .ok,
    ).toBe(false);
    expect(
      parseTemplateBody(
        { slug: "t", title: "T", collection: "c", initialBlocks: [{ type: "TextBlock" }] },
        "create",
      ).ok,
    ).toBe(true);
  });

  it("accepts localized titles and rejects empty ones", () => {
    expect(localizedText({ en: "Hi", fr: " Salut " }, 200)).toEqual({ en: "Hi", fr: "Salut" });
    expect(localizedText({ en: "  " }, 200)).toBeNull();
    expect(localizedText("", 200)).toBeNull();
  });

  it("treats a missing or blank collection filter as no filter", () => {
    expect(templateCollectionFilter(undefined)).toBeNull();
    expect(templateCollectionFilter("  ")).toBeNull();
    expect(templateCollectionFilter(" docs ")).toBe("docs");
  });
});

describe("legacy media helpers", () => {
  it("reads a storage key from the file path and refuses escapes", () => {
    expect(mediaKeyFromPath("/v1/content/media/file/content/abc/a%20b.png")).toBe(
      "content/abc/a b.png",
    );
    expect(mediaKeyFromPath("/v1/content/media/file/content/../secret")).toBeNull();
    expect(mediaKeyFromPath("/v1/content/media/file/other/abc.png")).toBeNull();
    expect(mediaKeyFromPath("/v1/content/media/file/content/%E0%A4%A")).toBeNull();
    expect(mediaKeyFromPath("/v1/content/media/other")).toBeNull();
  });

  it("rewrites an id, a bare key, and a media URL to the drive URI, and reports the change", () => {
    const uri = "drive://org:org/0b1f0c2d-3e4f-4a5b-8c6d-7e8f9a0b1c2d";
    const refs = {
      byId: new Map([["a1", uri]]),
      byKey: new Map([["content/a1/logo.png", uri]]),
    };
    const content = {
      blocks: [
        { props: { src: "/v1/content/media/file/content/a1/logo.png" } },
        { props: { src: "https://example.com/v1/content/media/file/content/a1/logo.png" } },
        { props: { src: "content/a1/logo.png", alt: "Logo" } },
        { props: { src: "a1" } },
        { props: { src: "/v1/content/media/file/content/other/x.png" } },
      ],
      properties: { hero: "a1" },
    };
    const r = rewriteLegacyMedia(content, refs);
    expect(r.changed).toBe(true);
    expect(r.value).toEqual({
      blocks: [
        { props: { src: uri } },
        { props: { src: uri } },
        { props: { src: uri, alt: "Logo" } },
        { props: { src: uri } },
        { props: { src: "/v1/content/media/file/content/other/x.png" } },
      ],
      properties: { hero: uri },
    });
    expect(content.blocks[0]!.props.src).toBe("/v1/content/media/file/content/a1/logo.png");
  });

  it("reports no change when no legacy reference is present", () => {
    const r = rewriteLegacyMedia(
      { blocks: [{ props: { src: "drive://org:org/x" } }] },
      {
        byId: new Map(),
        byKey: new Map(),
      },
    );
    expect(r.changed).toBe(false);
  });
});
