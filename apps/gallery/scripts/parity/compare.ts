// Compare for the parity pipeline (README 5.5, step 3 and 4).
//
// Reads the web captures (parity-out/web, from capture.ts) and the native captures (parity-out/slint, same layout:
// <variant>.<theme>.<viewport>.png and .json with {parts:{name:{x,y,w,h}}}) and writes:
//   - parity-out/report.json and parity-out/report.html (the shape in src/parity-report.ts, read by the Report tab)
//   - parity-out/diff/<story>/...png, heatmaps from pixelmatch with anti-aliasing ignored
//
// The report is a data feed: raw numbers per case and part (geometry deltas in px, colour ΔE, the image score, the web
// checks and axe findings) and a status per case: `both` (a native capture exists), `missing-native`, or `web-only` (a
// component excluded on Slint). Nothing here passes or fails anything, and there is no threshold file. Exit 1 only on
// harness errors (a missing web capture, unreadable JSON).
//
// Run: node scripts/parity/compare.ts
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import pixelmatch from "pixelmatch";
import pngjs from "pngjs";
import type {
  AxeViolation,
  Box,
  ColourPart,
  GeometryPart,
  NativeCapture,
  ParityCase,
  ParityReport,
  ParityRow,
  ParityStatus,
  WebCapture,
} from "../../src/parity-report.ts";
import {
  DIFF_OUT,
  DIST,
  THEMES,
  VIEWPORT_NAMES,
  OUT,
  REPORT_HTML,
  REPORT_JSON,
  SLINT_OUT,
  WEB_OUT,
  casePath,
  isExcludedOnSlint,
  loadCases,
  type StoryJson,
} from "./shared.ts";

const { PNG } = pngjs;

/** pixelmatch colour distance threshold (0 to 1). Anti-aliasing is ignored by includeAA: false. */
const PIXEL_THRESHOLD = 0.1;

interface Decoded {
  width: number;
  height: number;
  data: Buffer;
}

type Rgb = [number, number, number];

// ---------- colour ----------

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** sRGB to CIE L*a*b* (D65). */
function toLab([r, g, b]: Rgb): [number, number, number] {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  const x = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
  const y = R * 0.2126729 + G * 0.7151522 + B * 0.072175;
  const z = (R * 0.0193339 + G * 0.119192 + B * 0.9503041) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE76(a: Rgb, b: Rgb): number {
  const la = toLab(a);
  const lb = toLab(b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

/** RGB of a pixel, composited over white so transparent pixels compare as the page shows them. */
function pixel(image: Decoded, x: number, y: number): Rgb {
  const i = (y * image.width + x) * 4;
  const alpha = image.data[i + 3]! / 255;
  return [0, 1, 2].map((k) => image.data[i + k]! * alpha + 255 * (1 - alpha)) as Rgb;
}

/** Points sampled for a part: its centre and four points 1 px inside its edges. Boxes under 3 px are skipped. */
function samplePoints(
  box: Box,
  width: number,
  height: number,
): { name: string; x: number; y: number }[] {
  if (box.w < 3 || box.h < 3) return [];
  const clamp = (value: number, max: number) => Math.min(max - 1, Math.max(0, Math.round(value)));
  const left = box.x + 1;
  const right = box.x + box.w - 2;
  const top = box.y + 1;
  const bottom = box.y + box.h - 2;
  const midX = box.x + box.w / 2;
  const midY = box.y + box.h / 2;
  return [
    { name: "centre", x: midX, y: midY },
    { name: "left", x: left, y: midY },
    { name: "right", x: right, y: midY },
    { name: "top", x: midX, y: top },
    { name: "bottom", x: midX, y: bottom },
  ].map((p) => ({ name: p.name, x: clamp(p.x, width), y: clamp(p.y, height) }));
}

/** The parts whose box holds text (the name without its `#2` repeat suffix). */
const TEXT_PARTS = new Set([
  "label",
  "title",
  "subtitle",
  "text",
  "fallback",
  "caption",
  "description",
  "hint",
  "shortcutKey",
  "externalHint",
  // The tooltip bubble (`content`, `body`): a box of text on a ground.
  "content",
  "body",
  // The separator's middle (an icon and a label).
  "container",
  // Parts of glyph-like or thin drawing, compared by the box average too: an icon's strokes, the count bubble of an avatar,
  // a dashed rule (the phase of its dashes is the engine's).
  "icon",
  "leadingIcon",
  "trailingIcon",
  "indicator",
  "more",
  "badge",
  "border",
]);

/** Components whose `root` is the text itself (there is no separate label part). */
const TEXT_ROOT_COMPONENTS = new Set(["Label", "Kbd", "Skeleton", "Spinner"]);

function isTextPart(name: string, component: string): boolean {
  const base = name.replace(/#\d+$/, "");
  return TEXT_PARTS.has(base) || (base === "root" && TEXT_ROOT_COMPONENTS.has(component));
}

/**
 * The mean colour of a part's box grown by 2 px on every side (composited over white), whole pixels only. The box is
 * grown so that a glyph row that sits half a pixel in or out of it (the web has fractional boxes, Slint whole ones) counts
 * in both captures.
 */
function averageColour(image: Decoded, origin: { x: number; y: number }, box: Box): Rgb {
  const grow = 2;
  const x0 = Math.max(0, Math.round(origin.x + box.x) - grow);
  const y0 = Math.max(0, Math.round(origin.y + box.y) - grow);
  const x1 = Math.min(image.width, Math.round(origin.x + box.x + box.w) + grow);
  const y1 = Math.min(image.height, Math.round(origin.y + box.y + box.h) + grow);
  const sum: Rgb = [0, 0, 0];
  let count = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const px = pixel(image, x, y);
      sum[0] += px[0];
      sum[1] += px[1];
      sum[2] += px[2];
      count++;
    }
  }
  return count === 0 ? [255, 255, 255] : [sum[0] / count, sum[1] / count, sum[2] / count];
}

/** A neighbour this much (ΔE) away from a sample point makes it an edge: its value is partly coverage, not colour. */
const EDGE_DELTA_E = 12;

/** Whether the pixel at (x, y), relative to the card origin, has a neighbour in `image` that is a very different colour. */
function onEdge(image: Decoded, origin: { x: number; y: number }, x: number, y: number): boolean {
  const px = Math.round(origin.x + x);
  const py = Math.round(origin.y + y);
  if (px < 1 || py < 1 || px >= image.width - 1 || py >= image.height - 1) return false;
  const centre = pixel(image, px, py);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
      if ((dx !== 0 || dy !== 0) && deltaE76(centre, pixel(image, px + dx, py + dy)) > EDGE_DELTA_E)
        return true;
  return false;
}

/**
 * The colour difference at a point, allowing for a half-pixel placement difference: the web has fractional edges and Slint
 * whole pixels, so a point 1 px inside a border can land on the border in one image and on the fill in the other. The
 * smaller of the best match of the web pixel among the native pixels within 1 px, and of the native pixel among the web ones.
 */
function bestMatchDeltaE(
  web: Decoded,
  native: Decoded,
  webOrigin: { x: number; y: number },
  nativeOrigin: { x: number; y: number },
  x: number,
  y: number,
): number {
  let best = Infinity;
  const at = (image: Decoded, dx: number, dy: number): Rgb | null => {
    const o = image === web ? webOrigin : nativeOrigin;
    const px = Math.round(o.x + x) + dx;
    const py = Math.round(o.y + y) + dy;
    return px < 0 || py < 0 || px >= image.width || py >= image.height
      ? null
      : pixel(image, px, py);
  };
  const w = at(web, 0, 0)!;
  const n = at(native, 0, 0)!;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nearNative = at(native, dx, dy);
      if (nearNative) best = Math.min(best, deltaE76(w, nearNative));
      const nearWeb = at(web, dx, dy);
      if (nearWeb) best = Math.min(best, deltaE76(nearWeb, n));
    }
  }
  return best;
}

// ---------- geometry ----------

/** Sort key for part names: the web capture order, then the native order for parts only the native capture has. */
function byCaptureOrder(web: Record<string, Box>, native: Record<string, Box>) {
  const order = new Map<string, number>();
  for (const key of [...Object.keys(web), ...Object.keys(native)])
    if (!order.has(key)) order.set(key, order.size);
  return (a: string, b: string) => order.get(a)! - order.get(b)!;
}

/** Every part's box difference (native minus web). Hidden web parts are not painted, so they are left out. */
function compareGeometry(web: Record<string, Box>, native: Record<string, Box>): GeometryPart[] {
  const parts: GeometryPart[] = [];
  const names = new Set([...Object.keys(web), ...Object.keys(native)]);
  // Slint rounds text widths up, by up to half a pixel per sibling. So x is compared as the step from the previous part
  // (in capture order, both sides list parts in tree order) and the error does not add up along a row. y, w and h, and
  // the x of the first part, stay absolute.
  let previous: { w: Box; n: Box } | null = null;
  for (const part of [...names].sort(byCaptureOrder(web, native))) {
    const w = web[part];
    const n = native[part];
    if (w?.hidden) continue;
    if (!w) {
      parts.push({ part, missing: "web" });
      continue;
    }
    if (!n) {
      parts.push({ part, missing: "native" });
      continue;
    }
    // The part's x is the absolute difference (the start of a row), or the step from the previous part's left edge or
    // right edge (a sibling after a text whose width was rounded up). The smallest of the three is reported.
    const absolute = w.x - n.x;
    const fromLeft = previous ? w.x - previous.w.x - (n.x - previous.n.x) : absolute;
    const fromRight = previous
      ? w.x - (previous.w.x + previous.w.w) - (n.x - (previous.n.x + previous.n.w))
      : absolute;
    const dx = [absolute, fromLeft, fromRight].reduce((a, b) =>
      Math.abs(b) < Math.abs(a) ? b : a,
    );
    previous = { w, n };
    parts.push({
      part,
      dx: round(dx),
      dy: round(w.y - n.y),
      dw: round(w.w - n.w),
      dh: round(w.h - n.h),
    });
  }
  return parts;
}

// ---------- files ----------

async function readJson<T>(path: string): Promise<T> {
  // A missing file is a harness error: capture.ts must have written every web case.
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch (error) {
    throw new Error(`cannot read ${path}: ${(error as Error).message}`);
  }
}

function decode(path: string): Decoded {
  return PNG.sync.read(readFileSync(path));
}

// ---------- per story ----------

interface Pending {
  variant: string;
  theme: string;
  viewport: string;
  web: WebCapture;
  geometry: GeometryPart[];
  colour: ParityCase["colour"];
  score: number | null;
  sizeMismatch: string | null;
  diff: string | null;
  hasNative: boolean;
}

async function comparePending(
  story: StoryJson,
  variant: string,
  theme: string,
  viewport: string,
): Promise<Pending> {
  const c = { story: story.id, variant, theme, viewport };
  const web = await readJson<WebCapture>(casePath(WEB_OUT, c, "json"));
  const webPngPath = casePath(WEB_OUT, c, "png");
  const nativeJsonPath = casePath(SLINT_OUT, c, "json");
  const nativePngPath = casePath(SLINT_OUT, c, "png");
  const hasWebPng = existsSync(webPngPath);
  const hasNative = existsSync(nativeJsonPath) && existsSync(nativePngPath);

  const pending: Pending = {
    variant,
    theme,
    viewport,
    web,
    geometry: [],
    colour: { maxDeltaE: null, parts: [] },
    score: null,
    sizeMismatch: null,
    diff: null,
    hasNative,
  };
  if (!hasNative) return pending;

  const native = await readJson<NativeCapture>(nativeJsonPath);
  pending.geometry = compareGeometry(web.parts, native.parts);

  if (!hasWebPng) return pending;
  const webImage = decode(webPngPath);
  const nativeImage = decode(nativePngPath);
  if (webImage.width !== nativeImage.width || webImage.height !== nativeImage.height) {
    pending.sizeMismatch = `${webImage.width}x${webImage.height} (web) vs ${nativeImage.width}x${nativeImage.height} (native)`;
    return pending;
  }

  // The boxes are relative to the story card, which sits at a different place in each screenshot.
  const webOrigin = web.origin ?? { x: 0, y: 0 };
  const nativeOrigin = native.origin;
  // Colour: each shared part sampled at its centre and 1 px inside its edges, in both captures. A text part is compared by
  // the average colour of its box instead (the two engines draw glyph strokes a little differently), and the centre of a
  // part that has text over it is not sampled. Each part reports its largest ΔE and where it occurs.
  const colourParts: ColourPart[] = [];
  const textBoxes = Object.entries(web.parts).filter(([name]) => isTextPart(name, story.component));
  for (const [part, box] of Object.entries(web.parts)) {
    if (!native.parts[part] || box.hidden) continue;
    if (isTextPart(part, story.component)) {
      const delta = deltaE76(
        averageColour(webImage, webOrigin, box),
        averageColour(nativeImage, nativeOrigin, native.parts[part]!),
      );
      colourParts.push({ part, point: "average", deltaE: round(delta) });
      continue;
    }
    // A point under another part's text (or within a pixel of it) is not compared: the two engines anti-alias glyphs
    // differently (the web uses subpixel colour fringes), and overlapping parts put a neighbour's text under the edges.
    const textOver = (x: number, y: number) =>
      textBoxes.some(
        ([name, t]) =>
          name !== part && x >= t.x - 1 && x <= t.x + t.w + 1 && y >= t.y - 1 && y <= t.y + t.h + 1,
      );
    let worst: { point: string; deltaE: number } | null = null;
    for (const point of samplePoints(box, webImage.width, webImage.height)) {
      if (textOver(point.x, point.y)) continue;
      // A point on an anti-aliased edge (a circle's curve, a glyph's stroke) is partly coverage: the two engines differ there.
      if (
        onEdge(webImage, webOrigin, point.x, point.y) ||
        onEdge(nativeImage, nativeOrigin, point.x, point.y)
      )
        continue;
      const delta = bestMatchDeltaE(
        webImage,
        nativeImage,
        webOrigin,
        nativeOrigin,
        point.x,
        point.y,
      );
      if (!worst || delta > worst.deltaE) worst = { point: point.name, deltaE: delta };
    }
    if (worst) colourParts.push({ part, point: worst.point, deltaE: round(worst.deltaE) });
  }
  pending.colour = {
    maxDeltaE: colourParts.reduce((max, p) => Math.max(max, p.deltaE), 0),
    parts: colourParts,
  };

  // Image: perceptual diff, anti-aliasing ignored. The heatmap is the pixelmatch output.
  const heatmap = new PNG({ width: webImage.width, height: webImage.height });
  const differing = pixelmatch(
    webImage.data,
    nativeImage.data,
    heatmap.data,
    webImage.width,
    webImage.height,
    {
      threshold: PIXEL_THRESHOLD,
      includeAA: false,
    },
  );
  pending.score = differing / (webImage.width * webImage.height);
  const diffPath = casePath(DIFF_OUT, c, "png");
  await mkdir(join(diffPath, ".."), { recursive: true });
  await writeFile(diffPath, PNG.sync.write(heatmap));
  pending.diff = relative(diffPath);
  return pending;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Path relative to parity-out/, with forward slashes, as the report and the Report tab use it. */
function relative(path: string): string {
  return path
    .slice(OUT.length + 1)
    .split("\\")
    .join("/");
}

/** A serious or critical accessibility violation (axe). Reported on its own: it is a design-token matter. */
function hasSeriousAxe(checks: ParityCase["web"]): boolean {
  return checks.axe.some((v) => v.impact === "serious" || v.impact === "critical");
}

function finishCase(p: Pending, storyId: string, webOnly: boolean): ParityCase {
  const c = { story: storyId, variant: p.variant, theme: p.theme, viewport: p.viewport };
  const status: ParityStatus = p.hasNative ? "both" : webOnly ? "web-only" : "missing-native";
  return {
    variant: p.variant,
    theme: p.theme,
    viewport: p.viewport,
    status,
    geometry: { parts: p.geometry },
    colour: p.colour,
    image: {
      // Compared at the precision the report stores (3 decimals).
      score: p.score === null ? null : round(p.score),
      sizeMismatch: p.sizeMismatch,
      diff: p.diff,
      web: relative(casePath(WEB_OUT, c, "png")),
      slint: p.hasNative ? relative(casePath(SLINT_OUT, c, "png")) : null,
    },
    web: p.web.checks,
  };
}

async function main(): Promise<void> {
  const { stories, cases } = loadCases();
  const rows: ParityRow[] = [];

  for (const story of stories) {
    const pending: Pending[] = [];
    for (const variant of story.variants) {
      for (const theme of THEMES) {
        for (const viewport of VIEWPORT_NAMES) {
          pending.push(await comparePending(story, variant.id, theme, viewport));
        }
      }
    }

    // A component excluded on Slint (such as Icon, a function there) has no native story to compare against.
    const webOnly = isExcludedOnSlint(story.component);
    const parityCases = pending.map((p) => finishCase(p, story.id, webOnly));
    const status: ParityStatus = parityCases.some((c) => c.status === "missing-native")
      ? "missing-native"
      : parityCases.every((c) => c.status === "web-only")
        ? "web-only"
        : "both";
    rows.push({ story: story.id, title: story.title, status, cases: parityCases });
  }

  const report: ParityReport = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    summary: {
      stories: rows.length,
      cases: cases.length,
      both: rows.filter((row) => row.status === "both").length,
      missingNative: rows.filter((row) => row.status === "missing-native").length,
      webOnly: rows.filter((row) => row.status === "web-only").length,
      contrast: rows.flatMap((row) => row.cases).filter((c) => hasSeriousAxe(c.web)).length,
    },
    rows,
  };
  await mkdir(OUT, { recursive: true });
  await writeFile(REPORT_JSON, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(REPORT_HTML, renderHtml(report));

  // The hosted build serves the report to the Report tab (README 5.6): copy it next to the static site.
  if (existsSync(DIST)) {
    await mkdir(join(DIST, "parity-out"), { recursive: true });
    await writeFile(
      join(DIST, "parity-out", "report.json"),
      `${JSON.stringify(report, null, 2)}\n`,
    );
    if (existsSync(DIFF_OUT))
      await cp(DIFF_OUT, join(DIST, "parity-out", "diff"), { recursive: true });
  }

  const s = report.summary;
  console.log(
    `parity report: ${s.stories} stories, ${s.cases} cases; ${s.both} both captures, ` +
      `${s.missingNative} missing native capture, ${s.webOnly} web only; ` +
      `${s.contrast} cases with serious or critical axe findings (${REPORT_JSON})`,
  );
}

// ---------- report.html ----------

function esc(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

function geometryCell(c: ParityCase): string {
  if (c.status !== "both") return "n/a";
  return c.geometry.parts
    .map((p) =>
      p.missing
        ? `${esc(p.part)}: missing in ${p.missing}`
        : `${esc(p.part)}: dx ${p.dx} dy ${p.dy} dw ${p.dw} dh ${p.dh}`,
    )
    .join("<br>");
}

function colourCell(c: ParityCase): string {
  if (c.colour.maxDeltaE === null) return "n/a";
  const parts = c.colour.parts
    .map((p) => `${esc(p.part)} ${esc(p.point)} ΔE ${p.deltaE}`)
    .join("<br>");
  return `max ΔE ${c.colour.maxDeltaE}${parts ? `<br>${parts}` : ""}`;
}

function imageCell(c: ParityCase): string {
  if (c.image.score === null)
    return c.image.sizeMismatch ? `sizes ${esc(c.image.sizeMismatch)}, not compared` : "n/a";
  return `${(c.image.score * 100).toFixed(3)}% of pixels differ`;
}

function webSummary(checks: ParityCase["web"]): string {
  const parts: string[] = [];
  if (!checks.hydrated) parts.push("not hydrated");
  for (const issue of checks.issues) parts.push(`${issue.kind}: ${issue.message}`);
  if (checks.serverDiff.compared && checks.serverDiff.same === false)
    parts.push(`server/hydrated: ${checks.serverDiff.detail}`);
  for (const step of checks.steps)
    if (!step.found) parts.push(`step ${step.do} target missing (${step.path.join(".")})`);
  for (const v of checks.axe as AxeViolation[])
    parts.push(`axe ${v.impact ?? "unrated"}: ${v.id} (${v.nodes})`);
  if (checks.captureError) parts.push(`capture error: ${checks.captureError}`);
  return parts.length ? parts.map(esc).join("<br>") : "none";
}

function renderHtml(report: ParityReport): string {
  const badge = (status: ParityStatus) => `<span class="s s-${status}">${status}</span>`;
  const summaryRows = report.rows
    .map(
      (row) =>
        `<tr><td><a href="#${esc(row.story)}">${esc(row.title)}</a><br><code>${esc(row.story)}</code></td>` +
        `<td>${badge(row.status)}</td><td>${row.cases.length}</td></tr>`,
    )
    .join("\n");
  const sections = report.rows
    .map((row) => {
      const cases = row.cases
        .map((c) => {
          const images = [
            `<figure><img src="${esc(c.image.web)}" alt="web"><figcaption>web</figcaption></figure>`,
            c.image.slint
              ? `<figure><img src="${esc(c.image.slint)}" alt="native"><figcaption>native</figcaption></figure>`
              : "",
            c.image.diff
              ? `<figure><img src="${esc(c.image.diff)}" alt="diff"><figcaption>diff</figcaption></figure>`
              : "",
          ].join("");
          return (
            `<tr><td>${esc(c.variant)}<br>${esc(c.theme)} / ${esc(c.viewport)}</td><td>${badge(c.status)}</td>` +
            `<td>${geometryCell(c)}</td><td>${colourCell(c)}</td><td>${imageCell(c)}</td><td>${webSummary(c.web)}</td></tr>` +
            `<tr class="imgs"><td colspan="6">${images}</td></tr>`
          );
        })
        .join("\n");
      return (
        `<section id="${esc(row.story)}"><h2>${esc(row.title)} ${badge(row.status)}</h2>` +
        `<table><thead><tr><th>case</th><th>status</th><th>geometry (px)</th><th>colour (ΔE)</th>` +
        `<th>image</th><th>web checks</th></tr></thead><tbody>${cases}</tbody></table></section>`
      );
    })
    .join("\n");
  const s = report.summary;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Parity report</title>
<style>
body{font:14px/1.4 system-ui,sans-serif;margin:24px;color:#1b1b1f;background:#fbfaf7}
table{border-collapse:collapse;width:100%;margin:8px 0 24px}
th,td{border:1px solid #d8d6cf;padding:6px 8px;vertical-align:top;text-align:left}
th{background:#f0eee8}
code{font-size:12px}
.s{padding:1px 6px;border-radius:4px;font-size:12px}
.s-both{background:#e4ebdc}.s-missing-native{background:#eee3b8}.s-web-only{background:#e2e6f0}
tr.imgs td{background:#fff}
figure{display:inline-block;margin:4px;vertical-align:top}
figure img{max-width:360px;image-rendering:pixelated;border:1px solid #ccc;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/16px 16px}
figcaption{font-size:12px;color:#555}
</style></head><body>
<h1>Parity report</h1>
<p>Generated ${esc(report.generatedAt)}. Raw numbers only: nothing here passes or fails.
${s.stories} stories: ${s.both} with both captures, ${s.missingNative} missing a native capture, ${s.webOnly} web only.
${s.cases} cases; ${s.contrast} with serious or critical axe findings.</p>
<table><thead><tr><th>story</th><th>status</th><th>cases</th></tr></thead><tbody>
${summaryRows}
</tbody></table>
${sections}
</body></html>
`;
}

main().catch((error: unknown) => {
  const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
  console.error(`parity compare: harness error: ${detail}`);
  process.exit(1);
});
