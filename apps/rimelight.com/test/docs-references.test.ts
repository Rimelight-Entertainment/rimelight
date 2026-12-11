import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vite-plus/test";
import type { DocsBundle } from "#docs/bundle";
import { defaultComponentBlocks, docReferenceErrors } from "#docs/references";

// The docs build check (packages/design README 4.10): every reference in a doc must resolve in the design bundle.
const here = dirname(fileURLToPath(import.meta.url));
const bundle = JSON.parse(
  readFileSync(resolve(here, "../../../packages/design/generated/docs.json"), "utf8"),
) as DocsBundle;
const fixturesDir = resolve(here, "fixtures/content");

describe("docs build check", () => {
  it("every fixture page's reference blocks resolve in the bundle", () => {
    const pages = readdirSync(fixturesDir).filter((f) => f.endsWith(".page.json"));
    expect(pages.length).toBeGreaterThan(0);
    for (const file of pages) {
      const page = JSON.parse(readFileSync(resolve(fixturesDir, file), "utf8"));
      expect(docReferenceErrors(page.content?.blocks ?? [], bundle), file).toEqual([]);
    }
  });

  it("every bundle component has a default page whose references all resolve", () => {
    for (const component of bundle.components) {
      expect(
        docReferenceErrors(defaultComponentBlocks(component.name) as never, bundle),
        component.name,
      ).toEqual([]);
    }
  });

  it("fails on a component, story, part or prop the bundle lacks", () => {
    const errors = docReferenceErrors(
      [
        { type: "ComponentApi", props: { component: "NoSuchComponent" } },
        { type: "ComponentExamples", props: { component: "Button", stories: ["no-such-story"] } },
        { type: "ComponentAnatomy", props: { component: "Button", parts: ["no-such-part"] } },
        { type: "ComponentApi", props: { component: "Button", show: ["noSuchProp"] } },
        { type: "ComponentApi", props: { component: "Button", hide: ["noSuchHiddenProp"] } },
      ],
      bundle,
    );
    expect(errors).toEqual([
      'ComponentApi: unknown component "NoSuchComponent"',
      'ComponentExamples: Button has no story "no-such-story"',
      'ComponentAnatomy: Button has no part "no-such-part"',
      'ComponentApi: Button has no prop "noSuchProp"',
      'ComponentApi: Button has no prop "noSuchHiddenProp"',
    ]);
  });
});
