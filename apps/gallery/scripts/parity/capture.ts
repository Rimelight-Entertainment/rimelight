// Web capture for the parity pipeline (README 5.5, steps 2 and 4).
//
// Serves the prerendered static gallery (`pnpm build` writes dist/) on a local port and, for every
// story x variant x theme x viewport, writes parity-out/web/<story>/<variant>.<theme>.<viewport>.{png,json}.
// The JSON holds the element boxes of every [data-part] (relative to the story card, the 24px-inset content box of the canvas; the PNG is the whole viewport-sized canvas) and the web-only checks.
//
// Report mode: a story that fails a check is recorded in its JSON and reported by compare.ts. This script exits 1
// only on harness errors (no build, the server or browser cannot start, a file cannot be written).
//
// Run: node scripts/parity/capture.ts (after `pnpm build`; needs `playwright install chromium` once).
import { createReadStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import {
  chromium,
  type Browser,
  type BrowserContext,
  type ConsoleMessage,
  type Page,
} from "playwright";
import AxeBuilder from "@axe-core/playwright";
import type {
  AxeViolation,
  Box,
  StepCheck,
  WebCapture,
  WebChecks,
  WebIssue,
} from "../../src/parity-report.ts";
import {
  DIST,
  VIEWPORTS,
  WEB_OUT,
  casePath,
  loadCases,
  type CaseRef,
  type StepJson,
} from "./shared.ts";

/** The stage: the page-sized canvas, what the screenshot shows. */
const CANVAS = ".gallery-canvas";
/** The story card inside the stage (24px inset): the origin of every geometry coordinate and the size in the JSON. */
const CARD = ".gallery-content";
const HYDRATE_TIMEOUT_MS = 15_000;
const HYDRATION_MESSAGE = /hydrat|mismatch/i;
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const BLOCKING_IMPACTS = ["serious", "critical"];
/** Web only: freezes motion so screenshots are stable. The native capture handles its own motion. */
const FREEZE_MOTION =
  `*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;` +
  `animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important;` +
  `caret-color:transparent!important}`;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

/** Serves the static build. A directory (or a path ending in `/`) maps to its index.html, as the prerendered pages expect. */
function serveStatic(root: string): Promise<{ server: Server; origin: string }> {
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
      let file = resolve(root, `.${pathname}`);
      if (file !== root && !file.startsWith(root + sep)) {
        res.writeHead(403).end();
        return;
      }
      const info = await stat(file).catch(() => null);
      if (pathname.endsWith("/") || info?.isDirectory()) file = join(file, "index.html");
      const found = await stat(file).catch(() => null);
      if (!found?.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain" }).end(`not found: ${pathname}`);
        return;
      }
      res.writeHead(200, { "Content-Type": MIME[extname(file)] ?? "application/octet-stream" });
      createReadStream(file).pipe(res);
    } catch (error) {
      res.writeHead(500).end(String(error));
    }
  });
  return new Promise((ok, fail) => {
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") fail(new Error("static server has no port"));
      else ok({ server, origin: `http://127.0.0.1:${address.port}` });
    });
  });
}

/** The gallery's `#app` inner HTML in a prerendered page (its div closes right before `</body>`), or null when the shell is missing. */
function appInner(html: string): string | null {
  const match = /<div id="app">([\s\S]*)<\/div>\s*<\/body>/.exec(html);
  return match?.[1] ?? null;
}

/**
 * Makes server and client markup comparable: drops comments, generated ids and the attributes that only the client
 * adds (data-hydrated, data-part, data-hover (a forced hover state), Solid's hydration keys `_hk`, which the server writes unquoted; `selected` and `checked`, which the client sets as properties), and whitespace between tags.
 */
function normaliseMarkup(html: string): string {
  return (
    html
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(
        /\s(?:id|for|_hk|data-hk|data-hydrated|data-part|data-hover|selected|checked|aria-(?:controls|labelledby|describedby|owns|activedescendant))(?:=(?:"[^"]*"|[^\s">]+))?(?=[\s>/])/g,
        "",
      )
      // The DOM writes a bare attribute (`data-sidebar`) as `data-sidebar=""`.
      .replace(/=""/g, "")
      // The DOM escapes `>` in an attribute value, the server does not.
      .replace(/&gt;/g, ">")
      .replace(/>\s+</g, "><")
      .trim()
  );
}

function firstDifference(a: string, b: string): string {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return `differs at character ${i}: server "${a.slice(Math.max(0, i - 40), i + 60)}" vs hydrated "${b.slice(Math.max(0, i - 40), i + 60)}"`;
}

/** Run on the page: the box of every [data-part] inside the canvas, relative to the story card origin. */
function dumpParts(selectors: { canvas: string; card: string }) {
  const canvas = document.querySelector<HTMLElement>(selectors.canvas);
  const card = document.querySelector<HTMLElement>(selectors.card);
  if (!canvas || !card) return null;
  const origin = card.getBoundingClientRect();
  const round = (value: number) => Math.round(value * 100) / 100;
  const parts: Record<string, { x: number; y: number; w: number; h: number; hidden?: true }> = {};
  // A part is hidden when it, or an ancestor, is not painted: `visibility: hidden` or `opacity: 0` (the closed tooltip). Such a
  // part has no look to compare, and its box carries the closed state's transform.
  const isHidden = (element: HTMLElement): boolean => {
    for (let e: HTMLElement | null = element; e && e !== canvas.parentElement; e = e.parentElement) {
      const style = getComputedStyle(e);
      if (style.visibility === "hidden" || style.opacity === "0") return true;
    }
    return false;
  };
  for (const element of canvas.querySelectorAll<HTMLElement>("[data-part]")) {
    const name = element.getAttribute("data-part") ?? "";
    if (!name) continue;
    // A repeated name (a list's items) gets a #2, #3 suffix; the native capture numbers them the same way.
    let key = name;
    for (let n = 2; key in parts; n++) key = `${name}#${n}`;
    const box = element.getBoundingClientRect();
    parts[key] = {
      x: round(box.left - origin.left),
      y: round(box.top - origin.top),
      w: round(box.width),
      h: round(box.height),
      ...(isHidden(element) ? { hidden: true as const } : {}),
    };
  }
  const stage = canvas.getBoundingClientRect();
  return {
    size: { width: round(origin.width), height: round(origin.height) },
    origin: { x: round(origin.left - stage.left), y: round(origin.top - stage.top) },
    parts,
  };
}

function checkSteps(steps: StepJson[]) {
  return steps.map((step) => ({
    do: step.do,
    path: step.path,
    found: Boolean(document.querySelector(`[data-node="${step.path.join(".")}"]`)),
  }));
}

function attachListeners(page: Page, issues: WebIssue[]) {
  page.on("console", (message: ConsoleMessage) => {
    const text = message.text();
    // The gallery has no favicon, so the browser's own 404 for it is not a gallery problem.
    if (/favicon/.test(message.location().url ?? "")) return;
    if (HYDRATION_MESSAGE.test(text)) issues.push({ kind: "hydration", message: text });
    else if (message.type() === "error") issues.push({ kind: "console-error", message: text });
  });
  page.on("pageerror", (error: Error) =>
    issues.push({ kind: "exception", message: error.message }),
  );
}

async function runAxe(page: Page): Promise<AxeViolation[]> {
  const results = await new AxeBuilder({ page }).include(CANVAS).withTags(AXE_TAGS).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact ?? null,
    help: violation.help,
    nodes: violation.nodes.length,
    // The first few offending nodes, with axe's own message (the contrast ratio and the colours it read).
    details: violation.nodes.slice(0, 6).map((node) => ({
      html: node.html.slice(0, 160),
      message: (node.any[0]?.message ?? node.failureSummary ?? "").slice(0, 240),
    })),
  }));
}

/**
 * The hydration check (README 5.5, step 4): the prerendered markup of the default state (light, desktop, chrome on)
 * against the DOM after `data-hydrated`. Other states are not prerendered, so they are not compared.
 */
async function compareServerMarkup(
  context: BrowserContext,
  origin: string,
  c: CaseRef,
  issues: WebIssue[],
): Promise<WebChecks["serverDiff"]> {
  const page = await context.newPage();
  attachListeners(page, issues);
  try {
    const response = await page.goto(`${origin}/stories/${c.story}/${c.variant}/`, {
      waitUntil: "load",
    });
    const serverHtml = response ? await response.text() : "";
    const expected = appInner(serverHtml);
    if (expected === null)
      return { compared: true, same: false, detail: "no #app in the prerendered HTML" };
    await page.waitForSelector("[data-hydrated]", { timeout: HYDRATE_TIMEOUT_MS });
    const actual = await page.evaluate(() => document.getElementById("app")?.innerHTML ?? "");
    const a = normaliseMarkup(expected);
    const b = normaliseMarkup(actual);
    return a === b
      ? { compared: true, same: true, detail: null }
      : { compared: true, same: false, detail: firstDifference(a, b) };
  } catch (error) {
    return {
      compared: true,
      same: false,
      detail: `comparison failed: ${(error as Error).message}`,
    };
  } finally {
    await page.close();
  }
}

async function captureCase(context: BrowserContext, origin: string, c: CaseRef): Promise<void> {
  const issues: WebIssue[] = [];
  const page = await context.newPage();
  attachListeners(page, issues);

  // ssr=off: the prerendered markup is the default state (light, desktop, chrome on) and hydration keeps server attributes, so a
  // capture of any other state must render on the client. The hydration check is compareServerMarkup, on the default state.
  const url =
    `${origin}/stories/${c.story}/${c.variant}/?chrome=off&theme=${c.theme}&viewport=${c.viewport}` +
    "&locale=en&scale=100&motion=full&ssr=off";
  let hydrated = false;
  let captureError: string | null = null;
  let size: WebCapture["size"] = null;
  let cardOrigin: WebCapture["origin"] = null;
  let parts: Record<string, Box> = {};
  let steps: StepCheck[] = [];
  let axe: AxeViolation[] = [];

  try {
    const response = await page.goto(url, { waitUntil: "load" });
    if (!response || !response.ok()) {
      issues.push({
        kind: "http",
        message: `HTTP ${response?.status() ?? "none"} for the prerendered page`,
      });
    }
    hydrated = await page.waitForSelector("[data-hydrated]", { timeout: HYDRATE_TIMEOUT_MS }).then(
      () => true,
      () => false,
    );
    if (!hydrated) issues.push({ kind: "capture", message: "data-hydrated never appeared" });

    await page.addStyleTag({ content: FREEZE_MOTION });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      );
    });

    steps = await page.evaluate(checkSteps, c.steps);
    const dump = await page.evaluate(dumpParts, { canvas: CANVAS, card: CARD });
    if (dump) {
      size = dump.size;
      cardOrigin = dump.origin;
      parts = dump.parts;
      await mkdir(dirname(casePath(WEB_OUT, c, "png")), { recursive: true });
      await page
        .locator(CANVAS)
        .first()
        .screenshot({
          path: casePath(WEB_OUT, c, "png"),
          animations: "disabled",
          caret: "hide",
        });
    } else {
      issues.push({
        kind: "capture",
        message: "no .gallery-canvas with a .gallery-content on the page",
      });
    }
    if (hydrated && dump) axe = await runAxe(page);
  } catch (error) {
    captureError = (error as Error).message;
  } finally {
    await page.close();
  }

  // Only the default state is prerendered, so the server-markup check runs on that state alone.
  const serverDiff: WebChecks["serverDiff"] =
    c.theme === "light" && c.viewport === "desktop"
      ? await compareServerMarkup(context, origin, c, issues)
      : { compared: false, same: null, detail: null };

  const blocking = axe.filter((v) => v.impact !== null && BLOCKING_IMPACTS.includes(v.impact));
  const ok =
    captureError === null &&
    hydrated &&
    issues.length === 0 &&
    steps.every((step) => step.found) &&
    serverDiff.same !== false &&
    blocking.length === 0;

  const capture: WebCapture = {
    schema: 1,
    story: c.story,
    variant: c.variant,
    theme: c.theme,
    viewport: c.viewport,
    url,
    size,
    origin: cardOrigin,
    parts,
    checks: { ok, hydrated, issues, serverDiff, steps, axe, captureError },
  };
  const file = casePath(WEB_OUT, c, "json");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(capture, null, 2)}\n`);
}

async function main(): Promise<void> {
  const { cases } = loadCases();
  const index = join(DIST, "index.html");
  if (!(await stat(index).catch(() => null))) {
    throw new Error(`no static build at ${DIST}: run pnpm build in apps/gallery first`);
  }

  const { server, origin } = await serveStatic(DIST);
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch();
    const contexts = new Map<string, BrowserContext>();
    for (const [name, size] of Object.entries(VIEWPORTS)) {
      contexts.set(name, await browser.newContext({ viewport: size, deviceScaleFactor: 1 }));
    }
    let count = 0;
    for (const c of cases) {
      await captureCase(contexts.get(c.viewport)!, origin, c);
      count++;
      if (count % 10 === 0) console.log(`captured ${count}/${cases.length}`);
    }
    console.log(`captured ${count} web cases into ${WEB_OUT}`);
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch((error: unknown) => {
  const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
  console.error(`parity capture: harness error: ${detail}`);
  process.exit(1);
});
