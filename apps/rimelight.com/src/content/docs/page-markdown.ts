import { blocksToMarkdown } from "../markdown";
import type { BaseBlock } from "../types/blocks";

export interface AgentMarkdownOptions {
  siteUrl?: string;
  llmsUrl?: string;
  sourceUrl?: string;
}

function resolveLocalized(val: unknown, locale: string = "en"): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (typeof val === "object" && val !== null) {
    const rec = val as Record<string, string>;
    return rec[locale] || rec["en"] || Object.values(rec)[0] || "";
  }
  return typeof val === "number" ? String(val) : "";
}

export interface MarkdownSource {
  slug: string;
  collection: string;
  title: Record<string, string>;
  description?: Record<string, string> | null;
  blocks: BaseBlock[];
  properties: Record<string, any>;
}

/** Renders a page into clean, agent-ready Markdown with YAML frontmatter. */
export function renderPageAsMarkdown(
  page: MarkdownSource,
  locale: string = "en",
  options: AgentMarkdownOptions = {},
): string {
  const { siteUrl = "https://rimelight.com", llmsUrl = "/llms.txt", sourceUrl } = options;
  const title = resolveLocalized(page.title, locale) || "Untitled";
  const description = resolveLocalized(page.description, locale);
  const version = page.properties["version"];
  const lines = [
    "---",
    `title: ${JSON.stringify(title)}`,
    ...(description ? [`description: ${JSON.stringify(description)}`] : []),
    ...(version ? [`version: ${JSON.stringify(version)}`] : []),
    `collection: ${JSON.stringify(page.collection)}`,
    "---",
    "",
    "> Documentation Index",
    `> Fetch the complete documentation index at: ${new URL(llmsUrl, siteUrl).href}`,
    "",
    `# ${title}`,
    "",
    blocksToMarkdown(page.blocks),
    "",
  ];
  if (sourceUrl) lines.push(`Source: ${new URL(sourceUrl, siteUrl).href}`, "");
  return lines.join("\n");
}
