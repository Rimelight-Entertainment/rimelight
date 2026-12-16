import { Hono } from "hono";
import tokens from "@rimelight/design/tokens.json";

const DEFAULT_SIZE = 256;
const MIN_SIZE = 10;
const MAX_SIZE = 4000;
const BG_COLOR = tokens["color.palette.primary.solid"].$value.light;
const TEXT_COLOR = "#FFFFFF";
const FONT_FAMILY = tokens["font.sans"].$value
  .map((f: string) => (f.includes(" ") ? `'${f}'` : f))
  .join(", ");

function clampSize(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.min(Math.max(Math.floor(value), MIN_SIZE), MAX_SIZE);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseDimensions(raw?: string): { width: number; height: number } {
  if (!raw) return { width: DEFAULT_SIZE, height: DEFAULT_SIZE };
  const [rawW, rawH] = raw.toLowerCase().split("x");
  const width = clampSize(parseInt(rawW ?? "", 10), DEFAULT_SIZE);
  const height = rawH !== undefined ? clampSize(parseInt(rawH, 10), width) : width;
  return { width, height };
}

function renderPlaceholderSvg(width: number, height: number, rawText?: string): string {
  const label = rawText !== undefined && rawText.length > 0 ? rawText : `${width} × ${height}`;
  const lines = label.split("\\n");
  const fontSize = Math.max(Math.floor(Math.min(width, height) / 8), 12);
  const lineHeight = Math.round(fontSize * 1.25);
  const startOffset = -((lines.length - 1) * lineHeight) / 2;

  const textContent =
    lines.length === 1
      ? `<text x="50%" y="50%" fill="${TEXT_COLOR}" font-family="${FONT_FAMILY}" font-size="${fontSize}px" font-weight="600" text-anchor="middle" dominant-baseline="middle">${escapeXml(lines[0]!)}</text>`
      : `<text x="50%" y="50%" fill="${TEXT_COLOR}" font-family="${FONT_FAMILY}" font-size="${fontSize}px" font-weight="600" text-anchor="middle" dominant-baseline="middle">${lines
          .map((line, i) => {
            const dy = i === 0 ? startOffset : lineHeight;
            return `<tspan x="50%" dy="${dy}px">${escapeXml(line)}</tspan>`;
          })
          .join("")}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="${BG_COLOR}"/>
  ${textContent}
</svg>`;
}

const placeholder = new Hono();

placeholder.get("/", (c) => {
  const svg = renderPlaceholderSvg(DEFAULT_SIZE, DEFAULT_SIZE, c.req.query("text"));
  c.header("Content-Type", "image/svg+xml; charset=utf-8");
  c.header("Cache-Control", "public, max-age=31536000, immutable");
  c.header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");
  return c.body(svg);
});

placeholder.get("/:dimensions", (c) => {
  const { width, height } = parseDimensions(c.req.param("dimensions"));
  const svg = renderPlaceholderSvg(width, height, c.req.query("text"));
  c.header("Content-Type", "image/svg+xml; charset=utf-8");
  c.header("Cache-Control", "public, max-age=31536000, immutable");
  c.header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");
  return c.body(svg);
});

export default placeholder;
