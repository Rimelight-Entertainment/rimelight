import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vite-plus/test";

import site from "../src/pages.json";

// `src/pages.json` is the website's page table, the same one every Rimelight app declares: each route file and each header or
// footer link has a row. A row with `planned` is a page the menu already links to and that isn't built yet.

const src = join(dirname(fileURLToPath(import.meta.url)), "../src");
const routes = join(src, "routes");

function tsx(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsx(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });
}

/** The address a route file answers, or `undefined` for a layout and the "not found" page. */
function address(file: string): string | undefined {
  const stem = relative(routes, file).slice(0, -".tsx".length).split(sep);
  // A file beside a folder with an index of its own is the layout round that folder.
  if (existsSync(join(routes, ...stem, "index.tsx"))) return undefined;
  const last = stem[stem.length - 1]!;
  if (last.startsWith("(") || stem.some((part) => part.includes("404"))) return undefined;
  const parts = stem
    .filter((part) => part !== "[locale]" && !/^\(.*\)$/.test(part))
    .map((part) => part.replace(/^\[(?:\.\.\.)?(.+)\]$/, ":$1"));
  if (last === "index") parts.pop();
  return `/${parts.join("/")}`;
}

function answers(path: string, link: string): boolean {
  const wanted = path.split("/");
  const got = link.split("/");
  return (
    wanted.length === got.length &&
    wanted.every((part, i) => part.startsWith(":") || part === got[i])
  );
}

const built = new Set(tsx(routes).flatMap((file) => address(file) ?? []));

describe("the page table", () => {
  test("has a row for every route file", () => {
    const listed = new Set(site.pages.map((page) => page.path));
    expect([...built].filter((path) => !listed.has(path))).toEqual([]);
  });

  test("has no built row without a route file", () => {
    const missing = site.pages.filter((page) => !("planned" in page) && !built.has(page.path));
    expect(missing.map((page) => page.path)).toEqual([]);
  });

  test("has a row for every header and footer link", () => {
    const links = tsx(join(src, "components/app")).flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/(?:getLocaleUrl\(|href: |href=)"(\/[^"]*)"/g)].map(
        (match) => match[1]!,
      ),
    );
    const unknown = links.filter(
      (link) => !link.startsWith("/api/") && !site.pages.some((page) => answers(page.path, link)),
    );
    expect(unknown).toEqual([]);
  });
});
