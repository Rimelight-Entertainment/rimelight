// Writes every story variant and the other gallery pages as static HTML with the hydration script.
// Run by `pnpm build` after `vp build` (client) and `vp build --ssr src/entry-server.tsx` (server).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { fillShell } from "./shell.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");

const server = (await import(
  pathToFileURL(join(root, "node_modules/.gallery-ssr/entry-server.js")).href
)) as {
  render: (url: string) => { head: string; html: string };
  pageUrls: () => string[];
};
const template = await readFile(join(dist, "index.html"), "utf8");

for (const url of server.pageUrls()) {
  const file = url === "/" ? join(dist, "index.html") : join(dist, url.slice(1), "index.html");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, fillShell(template, server.render(url)));
  console.log(`prerendered ${url}`);
}
