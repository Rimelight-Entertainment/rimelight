/**
 * The design docs bundle (packages/design generated/docs.json): every component's spec, its code
 * snippets, the icon and token indexes. The reference blocks and the default component pages read
 * it; nothing about a component is written into the content pages.
 */

export interface DocsProp {
  name: string;
  type: unknown;
  default?: unknown;
  description?: string;
  platforms?: string[];
  reason?: string;
  open?: boolean;
}

export interface DocsSlot {
  name: string;
  description?: string;
  kind?: string;
  part?: string;
}

export interface DocsEvent {
  name: string;
  args?: unknown[];
  description?: string;
}

export interface DocsComponent {
  name: string;
  category?: string;
  description?: string;
  platforms: Record<string, string>;
  excluded: null | { platform: string; reason: string };
  props: DocsProp[];
  model?: Array<{ name: string; fields: unknown[] }>;
  slots?: DocsSlot[];
  events?: DocsEvent[];
  controlled?: unknown;
  parts?: unknown[];
  strings?: string[];
  theme?: { slots?: string[]; base?: Record<string, unknown>; variants?: Record<string, unknown> };
  seed?: unknown;
  /** Design guidance, keyboard and accessibility notes, when the spec writes them. */
  guidance?: unknown;
  a11y?: unknown;
  keyboard?: unknown;
  snippets: { tsx: string; slint: string };
  stories: Array<{ id: string; title?: string; description?: string }>;
}

export interface DocsBundle {
  $generated: string;
  schema: number;
  version: string;
  platforms: string[];
  components: DocsComponent[];
  icons: { prefix: string; names: string[] };
  tokens: Record<string, { $type?: string; $value?: unknown }>;
}

let loaded: Promise<DocsBundle> | undefined;

/** The bundle, loaded once on first use (a separate chunk, so pages without docs do not download it). */
export function loadDocsBundle(): Promise<DocsBundle> {
  loaded ??= import("@rimelight/design/docs.json").then((m) => m.default as unknown as DocsBundle);
  return loaded;
}

/** The URL and page-slug form of a component name: `InputMenu` is `input-menu`, `Modal` is `modal`. */
export function componentSlug(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/** A component by its spec name or by its slug (`Modal` or `modal`, `InputMenu` or `input-menu`). */
export function findComponent(bundle: DocsBundle, name: string): DocsComponent | undefined {
  const slug = componentSlug(name);
  return bundle.components.find((c) => componentSlug(c.name) === slug);
}

/** The part names a component's anatomy can show: its spec parts and its theme slots. */
export function componentPartNames(component: DocsComponent): string[] {
  const names = new Set<string>();
  for (const slot of component.theme?.slots ?? []) names.add(slot);
  for (const slot of component.slots ?? []) if (slot.part) names.add(slot.part);
  return [...names];
}

/** A spec type as text for the API tables. */
export function typeText(type: unknown): string {
  if (typeof type === "string") return type;
  if (Array.isArray(type)) return type.map(typeText).join(" | ");
  if (type && typeof type === "object") {
    const t = type as Record<string, unknown>;
    if (Array.isArray(t["enum"])) return (t["enum"] as string[]).map((v) => `"${v}"`).join(" | ");
    if (typeof t["list"] !== "undefined") return `[${typeText(t["list"])}]`;
    if (Array.isArray(t["union"])) return (t["union"] as unknown[]).map(typeText).join(" | ");
    if (typeof t["props"] === "string") return `${t["props"]}Props`;
    if (Array.isArray(t["fn"])) return "callback";
  }
  return "unknown";
}
