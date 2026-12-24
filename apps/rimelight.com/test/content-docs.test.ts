import { describe, expect, it } from "vite-plus/test";
import { extractHeadingsFromBlocks, slugifyHeading } from "#content/docs/toc";
import { buildDocsNav, switchDocsVersion } from "#content/docs/versions";
import { resolveRichText, richTextToPlain } from "#content/richtext";

describe("docs table of contents", () => {
  it("slugifies titles into valid URL anchor slugs", () => {
    expect(slugifyHeading("Getting Started with Rimelight!")).toBe(
      "getting-started-with-rimelight",
    );
    expect(slugifyHeading("Section 1.2: Advanced Features")).toBe("section-12-advanced-features");
  });

  it("derives heading depth from nesting (rich titles, no stored level)", () => {
    const t = (text: string) => [{ type: "text", text }];
    const blocks: any[] = [
      {
        id: "1",
        type: "SectionBlock",
        props: { title: t("Introduction") },
        children: [
          { id: "2", type: "SectionBlock", props: { title: t("Core Concepts") }, children: [] },
          {
            id: "3",
            type: "CalloutBlock",
            props: {},
            children: [{ id: "4", type: "SectionBlock", props: { title: t("Inside a callout") } }],
          },
        ],
      },
      { id: "5", type: "SectionBlock", props: { title: { en: t("Configuration") } } },
    ];

    expect(extractHeadingsFromBlocks(blocks)).toEqual([
      { depth: 2, slug: "introduction", text: "Introduction" },
      { depth: 3, slug: "core-concepts", text: "Core Concepts" },
      { depth: 3, slug: "inside-a-callout", text: "Inside a callout" },
      { depth: 2, slug: "configuration", text: "Configuration" },
    ]);
  });
});

describe("docs versions", () => {
  const entries = [
    "v1/website/overview/introduction",
    "v1/website/components/button",
    "v1/api/overview",
    "v2/website/overview/introduction",
  ].map((slug) => ({ slug, title: { en: slug.split("/").at(-1)! } }));

  it("opens the newest version and keeps the page when switching versions", () => {
    const nav = buildDocsNav(entries, { basePath: "/en/company/docs" });
    expect(nav.versions).toEqual(["v2", "v1"]);
    expect(nav.slug).toBe("v2/website/overview/introduction");
    const to = (path: string) =>
      switchDocsVersion(entries, { basePath: "/en/company/docs", path, target: "v1" });
    expect(to("website/overview/introduction")).toBe(
      "/en/company/docs/v1/website/overview/introduction",
    );
    expect(to("api/missing")).toBe("/en/company/docs/v1/api/overview");
  });
});

describe("rich text", () => {
  const text = (value: string) => [{ type: "text", text: value }];

  it("falls back to English, then to the first language present", () => {
    expect(resolveRichText({ es: text("hola"), en: text("hi") }, "es")).toEqual(text("hola"));
    expect(resolveRichText({ es: text("hola"), en: text("hi") }, "de")).toEqual(text("hi"));
    expect(resolveRichText({ es: text("hola") }, "de")).toEqual(text("hola"));
  });

  it("counts a mention as its title", () => {
    const mention = {
      type: "mention",
      entryId: "e",
      collection: "character",
      slug: "a",
      title: "Aleph",
    };
    expect(richTextToPlain([...text("Hi "), mention])).toBe("Hi Aleph");
  });
});
