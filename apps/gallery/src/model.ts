import docs from "@rimelight/design/docs.json" with { type: "json" };

// ---------- generated data (packages/design/generated, do not edit) ----------

export interface StepSpec {
  do: "focus" | "hover" | "press" | "open";
  /** Node path: [top-level index, child index, ...], matching the `data-node` attribute. */
  path: number[];
  key?: string;
}

export interface ComponentNodeSpec {
  kind: "component";
  component: string;
  props: Record<string, unknown>;
  forced: string[];
  slots: Record<string, NodeSpec[] | NodeSpec | string>;
  children: string | NodeSpec[];
}

export interface LayoutNodeSpec {
  kind: "layout";
  layout: "row" | "column";
  caption?: string;
  children: NodeSpec[];
}

export type NodeSpec = ComponentNodeSpec | LayoutNodeSpec;

export interface VariantSpec {
  id: string;
  title: string;
  afterRender: string;
  steps: StepSpec[];
  tree: NodeSpec[];
}

export interface StorySpec {
  id: string;
  title: string;
  component: string;
  variants: VariantSpec[];
}

export type PropType =
  | string
  | { enum: string[] }
  | { union: unknown[] }
  | { list: unknown }
  | { props: string }
  | { fn: unknown }
  | Record<string, unknown>;

export interface SpecProp {
  name: string;
  type: PropType;
  default: unknown;
  description?: string;
  platforms?: string[];
}

export interface SpecSlot {
  name: string;
  description?: string;
  platforms?: string[];
  reason?: string;
}

export interface SpecEvent {
  name: string;
  args?: unknown[];
  description?: string;
  platforms?: string[];
}

export interface SpecControlled {
  prop: string;
  event: string;
  default?: unknown;
}

export interface ComponentSpec {
  name: string;
  category: string;
  description: string;
  platforms: { web: string; slint: string };
  tier?: number;
  excluded?: string | null;
  props: SpecProp[];
  slots?: SpecSlot[];
  events?: SpecEvent[];
  controlled?: SpecControlled[];
  parts?: string[];
  snippets?: { tsx?: string; slint?: string };
  seed?: { notes?: string };
}

/** Where a component is on one platform: the spec's status words. */
export type Status = "done" | "in-progress" | "planned" | "excluded";

/** The story layout table (generate.ts STORY_LAYOUT): lengths in px, the caption's type style and colour token. */
export interface StoryLayout {
  pagePadding: number;
  sectionGap: number;
  rowGap: number;
  columnGap: number;
  captionGap: number;
  captionType: string;
  captionColor: string;
  textType: string;
  textColor: string;
}

interface DocsBundle {
  layout: StoryLayout;
  components: ComponentSpec[];
  stories: StorySpec[];
}

const DOCS = docs as unknown as DocsBundle;

export const STORY_LAYOUT = DOCS.layout;

export const SPECS = new Map(DOCS.components.map((component) => [component.name, component]));

// ---------- entries: foundations pages and component stories ----------

export const SECTIONS = [
  { id: "overview", title: "Overview" },
  { id: "foundations", title: "Foundations" },
  { id: "components", title: "Components" },
  { id: "templates", title: "Templates" },
  { id: "shell", title: "Shell" },
] as const;

export const FOUNDATION_PAGES = [
  { slug: "ramps", title: "Ramps" },
  { slug: "roles", title: "Roles" },
  { slug: "contrast", title: "Contrast" },
  { slug: "type", title: "Type" },
  { slug: "spacing", title: "Spacing" },
  { slug: "radius", title: "Radius" },
  { slug: "shadows", title: "Shadows" },
  { slug: "icons", title: "Icons" },
] as const;

export interface Entry {
  id: string;
  title: string;
  section: string;
  component?: string;
  variants: VariantSpec[];
  /** True when the component has no story yet: the page shows its API and status only. */
  apiOnly?: boolean;
}

const FOUNDATION_VARIANT: VariantSpec = {
  id: "default",
  title: "Default",
  afterRender: "none",
  steps: [],
  tree: [],
};

/** The spec name as a story id part: InputMenu is input-menu. */
export function slugOf(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

const STORY_COMPONENTS = new Set(DOCS.stories.map((story) => story.component));

export const COVERAGE_ID = "overview/coverage";

export const ENTRIES: Entry[] = [
  { id: COVERAGE_ID, title: "Coverage", section: "overview", variants: [FOUNDATION_VARIANT] },
  ...FOUNDATION_PAGES.map((page) => ({
    id: `foundations/${page.slug}`,
    title: page.title,
    section: "foundations",
    variants: [FOUNDATION_VARIANT],
  })),
  ...DOCS.stories.map((story) => ({
    id: story.id,
    title: story.title,
    section: story.id.split("/")[0] ?? "components",
    component: story.component,
    variants: story.variants,
  })),
  ...DOCS.components
    .filter((component) => !STORY_COMPONENTS.has(component.name))
    .map((component) => ({
      id: `components/${slugOf(component.name)}`,
      title: component.name,
      section: "components",
      component: component.name,
      variants: [FOUNDATION_VARIANT],
      apiOnly: true,
    })),
];

/** Every spec component, in spec order. */
export const COMPONENT_LIST: ComponentSpec[] = DOCS.components;

/** The ids of the stories each component has, by component name. */
export const STORIES_BY_COMPONENT = new Map<string, StorySpec>(
  DOCS.stories.map((story) => [story.component, story]),
);

export const DEFAULT_ENTRY_ID = "overview/coverage";

export function findEntry(id: string | undefined): Entry | undefined {
  return ENTRIES.find((entry) => entry.id === id);
}

/** The root of a story variant: the first component node, depth first. Its props take the panel's overrides. */
export function findRootPath(nodes: NodeSpec[], prefix = ""): string | undefined {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node) continue;
    const at = prefix ? `${prefix}.${i}` : String(i);
    if (node.kind === "component") return at;
    const inner = findRootPath(node.children, at);
    if (inner) return inner;
  }
  return undefined;
}

// ---------- URL state (README 5.2) ----------

export const THEMES = ["light", "dark"] as const;
export const LOCALES = ["en", "pt"] as const;
export const VIEWPORTS = ["desktop", "tablet", "phone"] as const;
export const MOTIONS = ["full", "reduced"] as const;

export type Theme = (typeof THEMES)[number];
export type Locale = (typeof LOCALES)[number];
export type Viewport = (typeof VIEWPORTS)[number];
export type Motion = (typeof MOTIONS)[number];

/** Canvas widths in CSS pixels. Desktop fills the stage. */
export const VIEWPORT_WIDTH: Record<Viewport, string> = {
  desktop: "100%",
  tablet: "834px",
  phone: "390px",
};

export interface GalleryState {
  story: string;
  variant: string;
  theme: Theme;
  locale: Locale;
  viewport: Viewport;
  /** Text scale in percent, 100 to 200. */
  scale: number;
  motion: Motion;
  chrome: boolean;
}

export type StageOptions = Pick<
  GalleryState,
  "theme" | "locale" | "viewport" | "scale" | "motion" | "chrome"
>;

const pick = <T extends string>(
  value: string | null | undefined,
  allowed: readonly T[],
  fallback: T,
): T => allowed.find((candidate) => candidate === value) ?? fallback;

/**
 * State from a URL. Query parameters win. A prerendered story page carries its
 * story and variant in the path (`/stories/<story id>/<variant>/`), so the same
 * markup hydrates on the server and in the browser.
 */
export function stateFromUrl(url: URL): GalleryState {
  const params = url.searchParams;
  let story = params.get("story") ?? undefined;
  let variant = params.get("variant") ?? undefined;

  const prefix = "/stories/";
  if (!story && url.pathname.startsWith(prefix)) {
    const parts = url.pathname.slice(prefix.length).split("/").filter(Boolean);
    if (parts.length >= 2) {
      variant ??= parts.pop();
      story = parts.join("/");
    }
  }

  const entry = findEntry(story) ?? findEntry(DEFAULT_ENTRY_ID);
  const first = entry?.variants[0]?.id ?? "default";
  const scale = Number.parseInt(params.get("scale") ?? "100", 10);

  return {
    story: entry?.id ?? DEFAULT_ENTRY_ID,
    variant: entry?.variants.some((v) => v.id === variant) ? (variant ?? first) : first,
    theme: pick(params.get("theme"), THEMES, "light"),
    locale: pick(params.get("locale"), LOCALES, "en"),
    viewport: pick(params.get("viewport"), VIEWPORTS, "desktop"),
    scale: Number.isFinite(scale) ? Math.min(200, Math.max(100, scale)) : 100,
    motion: pick(params.get("motion"), MOTIONS, "full"),
    chrome: params.get("chrome") !== "off",
  };
}

/** The query string for a state, written in README 5.2's order and with raw slashes in story ids. */
export function queryFor(state: GalleryState): string {
  const params = new URLSearchParams({
    story: state.story,
    variant: state.variant,
    theme: state.theme,
    locale: state.locale,
    viewport: state.viewport,
    scale: String(state.scale),
    motion: state.motion,
    chrome: state.chrome ? "on" : "off",
  });
  return `?${params.toString().replace(/%2F/g, "/")}`;
}

// ---------- prop controls ----------

export const PALETTES = [
  "primary",
  "secondary",
  "success",
  "warning",
  "error",
  "info",
  "neutral",
  "commentary",
  "ideation",
  "source",
] as const;

export const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

export type PropValues = Record<string, unknown>;
