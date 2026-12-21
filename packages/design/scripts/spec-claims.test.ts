// The spec claims what exists for each component (the `files` and `story` keys of spec/components/*.json); this test checks
// the claims against the web repository. Run from packages/design: vp test run scripts/spec-claims.test.ts
//
// For every spec component:
// - the route `components/<kebab name>` is in the generated route list, in docs.json (what the web gallery lists) and in
//   api.json (the API page and the coverage row);
// - the web files it claims exist, and the Slint files it claims are a non-empty list of paths (the native repository's
//   own test checks that they exist), or `null` for a component excluded from Slint;
// - the story it claims exists as spec/stories/<kebab name>.json with that id and a default variant.
// Every missing thing is listed in the failure message.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vite-plus/test";
import { galleryRoutes } from "../generate.ts";

const here = dirname(fileURLToPath(import.meta.url));
const designDir = resolve(here, "..");
const repoRoot = resolve(designDir, "..", "..");
const specDir = join(designDir, "spec");

const kebab = (s: string): string => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const readJson = (path: string): any => JSON.parse(readFileSync(path, "utf8"));

const components: any[] = readdirSync(join(specDir, "components"))
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => readJson(join(specDir, "components", f)));

describe("spec claims (web)", () => {
  it("reads every component spec", () => {
    expect(components.length).toBeGreaterThan(100);
  });

  it("every component has a route on both galleries' lists", () => {
    const routes = new Set(galleryRoutes(specDir).map((r) => r.id));
    const docs = readJson(join(designDir, "generated", "docs.json"));
    const inDocs = new Set<string>(docs.routes.map((r: { id: string }) => r.id));
    const api = readJson(join(designDir, "generated", "api.json"));
    const pages = new Set<string>(api.pages.map((p: { id: string }) => p.id));
    const rows = new Set<string>(api.coverage.rows.map((r: { id: string }) => r.id));
    const problems: string[] = [];
    for (const c of components) {
      const id = `components/${kebab(c.name)}`;
      if (!routes.has(id)) problems.push(`${c.name}: no route ${id} in the route list`);
      if (!inDocs.has(id)) problems.push(`${c.name}: no route ${id} in docs.json`);
      if (!pages.has(id)) problems.push(`${c.name}: no API page ${id} in api.json`);
      if (!rows.has(id)) problems.push(`${c.name}: no coverage row ${id} in api.json`);
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("every component claims its files, and the claimed web files exist", () => {
    const problems: string[] = [];
    for (const c of components) {
      const files = c.files;
      if (!files) {
        problems.push(`${c.name}: no files claim`);
        continue;
      }
      if (c.excluded?.platform === "web") {
        if (files.web !== null)
          problems.push(`${c.name}: files.web is not null (excluded from web)`);
      } else if (!Array.isArray(files.web) || files.web.length === 0) {
        problems.push(`${c.name}: no web files claimed`);
      } else {
        for (const path of files.web as string[]) {
          if (!existsSync(join(repoRoot, path)))
            problems.push(`${c.name}: web file ${path} does not exist`);
        }
      }
      if (c.excluded?.platform === "slint") {
        if (files.slint !== null)
          problems.push(`${c.name}: files.slint is not null (excluded from slint)`);
      } else if (!Array.isArray(files.slint) || files.slint.length === 0) {
        problems.push(`${c.name}: no Slint files claimed`);
      }
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("every component has the story it claims, with a default variant", () => {
    const problems: string[] = [];
    for (const c of components) {
      const id = `components/${kebab(c.name)}`;
      if (c.story !== id) {
        problems.push(`${c.name}: claims the story ${JSON.stringify(c.story)}, expected ${id}`);
        continue;
      }
      const file = join(specDir, "stories", `${kebab(c.name)}.json`);
      if (!existsSync(file)) {
        problems.push(`${c.name}: no story file spec/stories/${kebab(c.name)}.json`);
        continue;
      }
      const story = readJson(file);
      if (story.id !== id) problems.push(`${c.name}: the story file has the id ${story.id}`);
      if (story.component !== c.name)
        problems.push(`${c.name}: the story file is for ${story.component}`);
      if (story.variants?.[0]?.id !== "default")
        problems.push(`${c.name}: the story has no default variant`);
    }
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("no story file is left without a component", () => {
    const names = new Set(components.map((c) => `${kebab(c.name)}.json`));
    const extra = readdirSync(join(specDir, "stories")).filter((f) => !names.has(f));
    expect(extra, `stories without a component: ${extra.join(", ")}`).toEqual([]);
  });
});
