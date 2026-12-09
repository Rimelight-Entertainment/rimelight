import { describe, expect, it } from "vite-plus/test";
import {
  featuresProblem,
  parseCollectionBody,
  pageTypeInUseMessage,
  SLUG_MESSAGE,
  SLUG_RE,
  taxonomyView,
  unknownTaxonomyMessage,
} from "../src/space/content/content-collections-logic.ts";
import {
  parseTemplateBody,
  localizedText,
  templateCollectionFilter,
} from "../src/space/content/content-templates-logic.ts";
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
    const parsed = parseCollectionBody(
      { collection: "wiki", slug: "news", label: "News" },
      "create",
    );
    expect(parsed).toEqual({
      ok: true,
      values: {
        collection: "wiki",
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
        collection: "wiki",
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
    expect(
      parseCollectionBody({ collection: "wiki", slug: "Bad Slug", label: "x" }, "create").ok,
    ).toBe(false);
    expect(parseCollectionBody({ collection: "wiki", slug: "ok", label: "" }, "create").ok).toBe(
      false,
    );
    expect(
      parseCollectionBody({ collection: "wiki", slug: "ok", label: "x", color: "red" }, "create")
        .ok,
    ).toBe(false);
    expect(parseCollectionBody({ slug: "ok", label: "x" }, "create").ok).toBe(false);
    expect(parseCollectionBody({ collection: "news", slug: "ok", label: "x" }, "create").ok).toBe(
      false,
    );
  });

  it("checks fields shape: a fields map is required, groups optional", () => {
    expect(
      parseCollectionBody(
        { collection: "wiki", slug: "a", label: "A", fields: { fields: [] } },
        "create",
      ).ok,
    ).toBe(false);
    const ok = parseCollectionBody(
      { collection: "wiki", slug: "a", label: "A", fields: { fields: { title: {} } } },
      "create",
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.values.fieldSchema).toEqual({ groups: {}, fields: { title: {} } });
  });

  it("needs one field on update and leaves the slug out when it is not sent", () => {
    expect(parseCollectionBody({ label: "Renamed" }, "update")).toEqual({
      ok: true,
      values: { name: { en: "Renamed" } },
    });
    expect(parseCollectionBody({}, "update").ok).toBe(false);
  });

  it("takes a new slug on update, checked the same way as on create", () => {
    expect(parseCollectionBody({ slug: "news-2" }, "update")).toEqual({
      ok: true,
      values: { slug: "news-2" },
    });
    expect(parseCollectionBody({ slug: "News" }, "update")).toEqual({
      ok: false,
      message: SLUG_MESSAGE,
    });
    expect(parseCollectionBody({ slug: "-news" }, "update").ok).toBe(false);
    expect(parseCollectionBody({ slug: "" }, "update").ok).toBe(false);
    expect(parseCollectionBody({ slug: 7 }, "update").ok).toBe(false);
    expect(parseCollectionBody({ slug: null }, "update").ok).toBe(false);
    expect(parseCollectionBody({ slug: "a".repeat(101) }, "update").ok).toBe(false);
    expect(parseCollectionBody({ slug: "a".repeat(100) }, "update").ok).toBe(true);
  });

  it("takes a slug with other fields in one update", () => {
    const parsed = parseCollectionBody({ slug: "news", icon: "i-lucide-newspaper" }, "update");
    expect(parsed).toEqual({
      ok: true,
      values: { slug: "news", icon: "i-lucide-newspaper" },
    });
  });

  it("refuses a delete while pages exist", () => {
    expect(pageTypeInUseMessage(0)).toBeNull();
    expect(pageTypeInUseMessage(1)).toBe("This page type has 1 page. Move or delete them first.");
    expect(pageTypeInUseMessage(3)).toContain("3 pages");
  });

  it("uses the slug rule", () => {
    expect(SLUG_RE.test("a-b-1")).toBe(true);
    expect(SLUG_RE.test("-a")).toBe(false);
  });

  it("accepts a routable path pattern or false in features", () => {
    const pattern = parseCollectionBody(
      { collection: "blog", slug: "news", label: "News", features: { routable: "/news/{slug}" } },
      "create",
    );
    expect(pattern.ok).toBe(true);
    if (pattern.ok)
      expect(pattern.values.featuresPatch).toEqual({
        routable: "/news/{slug}",
        labelPlural: "News",
      });
    expect(parseCollectionBody({ features: { routable: false } }, "update").ok).toBe(true);
  });

  it("refuses a routable that is not a path pattern", () => {
    expect(featuresProblem({ routable: "news/{slug}" })).not.toBeNull();
    expect(featuresProblem({ routable: "" })).not.toBeNull();
    expect(featuresProblem({ routable: 3 })).not.toBeNull();
    expect(featuresProblem({ routable: null })).not.toBeNull();
    expect(featuresProblem({ routable: `/${"x".repeat(200)}` })).not.toBeNull();
    expect(parseCollectionBody({ features: { routable: "bad" } }, "update").ok).toBe(false);
  });

  it("accepts taxonomies as an array of names and refuses anything else", () => {
    expect(featuresProblem({ taxonomies: ["category", "genre"] })).toBeNull();
    expect(featuresProblem({ taxonomies: [] })).toBeNull();
    expect(featuresProblem({ taxonomies: true })).not.toBeNull();
    expect(featuresProblem({ taxonomies: false })).not.toBeNull();
    expect(featuresProblem({ taxonomies: ["tag", ""] })).not.toBeNull();
    expect(featuresProblem({ taxonomies: [3] })).not.toBeNull();
    expect(parseCollectionBody({ features: { taxonomies: true } }, "update").ok).toBe(false);
  });

  it("names the unknown taxonomies in the 400 message", () => {
    expect(unknownTaxonomyMessage(["category", "tag"], ["category", "tag", "genre"])).toBeNull();
    expect(unknownTaxonomyMessage([], [])).toBeNull();
    expect(unknownTaxonomyMessage(["category", "nope", "nope"], ["category"])).toBe(
      "Unknown taxonomy: nope. Use a taxonomy from GET /v1/content/taxonomies.",
    );
  });
});

describe("taxonomy view", () => {
  it("gives the name (slug) and a plain English label", () => {
    expect(taxonomyView({ slug: "genre", label: { en: "Genre", fr: "Genre FR" } })).toEqual({
      name: "genre",
      label: "Genre",
    });
    expect(taxonomyView({ slug: "tag", label: "Tag" })).toEqual({ name: "tag", label: "Tag" });
    expect(taxonomyView({ slug: "x", label: {} })).toEqual({ name: "x", label: "" });
  });
});

describe("template body", () => {
  it("needs slug, title and collection on create", () => {
    const ok = parseTemplateBody(
      { slug: "t1", title: "Template", collection: "wiki", pageType: "docs" },
      "create",
    );
    expect(ok).toEqual({
      ok: true,
      values: {
        slug: "t1",
        title: { en: "Template" },
        collection: "wiki",
        pageType: "docs",
        initialBlocks: [],
      },
    });
    expect(parseTemplateBody({ slug: "t1", title: "T" }, "create").ok).toBe(false);
    expect(
      parseTemplateBody({ title: "T", collection: "wiki", pageType: "docs" }, "create").ok,
    ).toBe(false);
    expect(
      parseTemplateBody({ slug: "t1", title: "T", collection: "news", pageType: "docs" }, "create")
        .ok,
    ).toBe(false);
    expect(parseTemplateBody({ slug: "t1", title: "T", collection: "wiki" }, "create").ok).toBe(
      false,
    );
  });

  it("checks initialBlocks entries have a type", () => {
    expect(
      parseTemplateBody(
        { slug: "t", title: "T", collection: "wiki", pageType: "p", initialBlocks: [{}] },
        "create",
      ).ok,
    ).toBe(false);
    expect(
      parseTemplateBody(
        {
          slug: "t",
          title: "T",
          collection: "wiki",
          pageType: "p",
          initialBlocks: [{ type: "TextBlock" }],
        },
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
