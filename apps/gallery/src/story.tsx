import type { Component } from "solid-js";
import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import { Dynamic, isServer, type JSX } from "@solidjs/web";
import apiData from "@rimelight/design/api.json" with { type: "json" };
import { setCurrentLocale } from "@rimelight/i18n";
import { RLAvatar } from "@rimelight/ui/components/avatar/RLAvatar.tsx";
import { RLAvatarGroup } from "@rimelight/ui/components/avatar-group/RLAvatarGroup.tsx";
import { RLBadge } from "@rimelight/ui/components/badge/RLBadge.tsx";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLChip } from "@rimelight/ui/components/chip/RLChip.tsx";
import { RLIcon } from "@rimelight/ui/components/icon/RLIcon.tsx";
import { RLKbd } from "@rimelight/ui/components/kbd/RLKbd.tsx";
import { RLLabel } from "@rimelight/ui/components/label/RLLabel.tsx";
import { RLLink } from "@rimelight/ui/components/link/RLLink.tsx";
import { RLMeter } from "@rimelight/ui/components/meter/RLMeter.tsx";
import { RLProgress } from "@rimelight/ui/components/progress/RLProgress.tsx";
import { RLSeparator } from "@rimelight/ui/components/separator/RLSeparator.tsx";
import { RLSkeleton } from "@rimelight/ui/components/skeleton/RLSkeleton.tsx";
import { RLSpinner } from "@rimelight/ui/components/spinner/RLSpinner.tsx";
import { RLTooltip } from "@rimelight/ui/components/tooltip/RLTooltip.tsx";
import {
  COMPONENT_LIST,
  STORIES_BY_COMPONENT,
  findRootPath,
  slugOf,
  type ComponentNodeSpec,
  type ComponentSpec,
  type LayoutNodeSpec,
  type NodeSpec,
  type PropValues,
  type StageOptions,
  type StepSpec,
  type VariantSpec,
  STORY_LAYOUT,
  VIEWPORT_WIDTH,
} from "./model.ts";

/**
 * Spec component name to the @rimelight/ui component. A story that names a component
 * missing here renders a visible "not mapped" marker instead of failing the page.
 */
const COMPONENTS: Record<string, Component<any>> = {
  Avatar: RLAvatar,
  AvatarGroup: RLAvatarGroup,
  Badge: RLBadge,
  Button: RLButton,
  Chip: RLChip,
  Icon: RLIcon,
  Kbd: RLKbd,
  Label: RLLabel,
  Link: RLLink,
  Meter: RLMeter,
  Progress: RLProgress,
  Separator: RLSeparator,
  Skeleton: RLSkeleton,
  Spinner: RLSpinner,
  Tooltip: RLTooltip,
};

/** Stands in for a component the registry does not know. The node's `data-node` still marks its place. */
const Unmapped = () => <span class="gallery-unmapped">Component not mapped in the gallery</span>;

interface TreeContext {
  overrides: () => PropValues;
  rootAt: () => string | undefined;
}

interface NodeProps {
  node: NodeSpec;
  /** Node path, dot separated: the `data-node` attribute and the steps' `path`. */
  at: string;
  ctx: TreeContext;
}

/** A slot's nodes as JSX, wrapped under the slot's own path so steps can address them. */
function nodesOf(nodes: NodeSpec[], at: string, ctx: TreeContext): JSX.Element {
  return (
    <For each={nodes}>{(node, i) => <NodeView node={node} at={`${at}.${i()}`} ctx={ctx} />}</For>
  );
}

function ComponentNode(props: NodeProps) {
  const node = () => props.node as ComponentNodeSpec;

  // Slots become `<name>Slot` props (SCHEMA: web prop `leadingSlot`); the default slot is `children`.
  const merged = createMemo<PropValues>(() => {
    const spec = node();
    const values: PropValues = { ...spec.props };
    for (const [name, slot] of Object.entries(spec.slots)) {
      // A slot is a list of nodes, one node, or text (SCHEMA: `slots`).
      if (typeof slot === "string") values[`${name}Slot`] = slot;
      else
        values[`${name}Slot`] = nodesOf(
          Array.isArray(slot) ? slot : [slot],
          `${props.at}/${name}`,
          props.ctx,
        );
    }
    // Children are text or a node list. An empty list is no children at all: an empty fragment would hide the label.
    if (typeof spec.children === "string") {
      if (spec.children !== "") values["children"] = spec.children;
    } else if (spec.children.length > 0) {
      values["children"] = nodesOf(spec.children, props.at, props.ctx);
    }
    if (props.at === props.ctx.rootAt()) Object.assign(values, props.ctx.overrides());
    return values;
  });

  const Comp = () => COMPONENTS[node().component] ?? Unmapped;

  return (
    <div data-node={props.at} data-forced={node().forced[0]} style={{ display: "contents" }}>
      <Dynamic component={Comp()} {...merged()} />
    </div>
  );
}

function LayoutNode(props: NodeProps) {
  const node = () => props.node as LayoutNodeSpec;
  // The caption sits above the layout in a block of its own (Slint: a VerticalLayout around caption and layout).
  return (
    <div data-node={props.at} class="gallery-block">
      <Show when={node().caption}>{(caption) => <p class="gallery-caption">{caption()}</p>}</Show>
      <div class={["gallery-layout", { "is-column": node().layout === "column" }]}>
        <For each={node().children}>
          {(child, i) => <NodeView node={child} at={`${props.at}.${i()}`} ctx={props.ctx} />}
        </For>
      </div>
    </div>
  );
}

function NodeView(props: NodeProps) {
  return (
    <Show
      when={props.node.kind === "layout"}
      fallback={<ComponentNode node={props.node} at={props.at} ctx={props.ctx} />}
    >
      <LayoutNode node={props.node} at={props.at} ctx={props.ctx} />
    </Show>
  );
}

// ---------- client-only behaviour: forced states, afterRender actions, steps ----------

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function firstFocusable(root: Element): HTMLElement | null {
  return root.querySelector<HTMLElement>(FOCUSABLE);
}

function dispatch(target: HTMLElement, type: string, init: EventInit = {}) {
  target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true, ...init }));
}

function runSteps(root: HTMLElement, steps: StepSpec[]) {
  for (const step of steps) {
    const wrapper = root.querySelector<HTMLElement>(`[data-node="${step.path.join(".")}"]`);
    if (!wrapper) continue;
    const target =
      firstFocusable(wrapper) ?? (wrapper.firstElementChild as HTMLElement | null) ?? wrapper;
    switch (step.do) {
      case "focus":
        target.focus();
        break;
      case "hover":
        dispatch(target, "pointerover");
        dispatch(target, "mouseover");
        break;
      case "press":
        for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"])
          dispatch(target, type);
        break;
      case "open":
        target.click();
        break;
    }
    if (step.key) {
      target.dispatchEvent(
        new KeyboardEvent("keydown", { key: step.key, bubbles: true, cancelable: true }),
      );
    }
  }
}

function runAfterRender(root: HTMLElement, action: string) {
  switch (action) {
    case "focusFirstChip":
      firstFocusable(root)?.focus();
      break;
    case "focusSidebar":
      document.querySelector<HTMLElement>("[data-sidebar] button")?.focus();
      break;
    case "openPopover":
      root.querySelector<HTMLElement>("[aria-haspopup], [data-part='trigger']")?.click();
      break;
  }
}

// ---------- the stage ----------

export interface StageProps {
  story: () => { id: string };
  variant: () => VariantSpec;
  options: () => StageOptions;
  overrides: () => PropValues;
}

/**
 * Renders one story variant (or a foundations page's canvas). The canvas carries the
 * story id, variant, theme, locale, viewport, text scale and motion as attributes and
 * styles, and gets `data-hydrated` once hydration has settled on the client.
 */
export function Stage(props: StageProps) {
  let canvas: HTMLElement | undefined;
  const rootAt = createMemo(() => findRootPath(props.variant().tree));
  const ctx: TreeContext = {
    overrides: () => props.overrides(),
    rootAt,
  };

  onSettled(() => {
    if (isServer || !canvas) return;
    const root = canvas;
    root.setAttribute("data-hydrated", "");
    // Forced states (story data, not a component prop): the wrapper's first element is the component under test.
    // focus moves focus; hover sets data-hover, which the themes read as `hover:`. A pressed state (`active`) has no
    // data attribute in the state table (`data-active` is taken by rating and tabs), so the web gallery cannot force it.
    for (const forced of root.querySelectorAll<HTMLElement>("[data-forced]")) {
      const target = forced.firstElementChild as HTMLElement | null;
      if (!target) continue;
      if (forced.dataset["forced"] === "focus") firstFocusable(forced)?.focus();
      if (forced.dataset["forced"] === "hover") target.setAttribute("data-hover", "");
    }
    runAfterRender(root, props.variant().afterRender);
    runSteps(root, props.variant().steps);
  });

  return (
    <div
      ref={(el: HTMLElement) => (canvas = el)}
      class={["gallery-canvas", { "is-reduced-motion": props.options().motion === "reduced" }]}
      data-story={props.story().id}
      data-variant={props.variant().id}
      data-theme={props.options().theme}
      data-motion={props.options().motion}
      data-viewport={props.options().viewport}
      style={{
        // Chrome off is the capture stage: the page is already the viewport, so the canvas fills it.
        width: props.options().chrome ? VIEWPORT_WIDTH[props.options().viewport] : "100%",
        "font-size": `${props.options().scale}%`,
        // The story layout table from the bundle (SCHEMA.md Stories), read by gallery.css.
        "--story-page-padding": `${STORY_LAYOUT.pagePadding}px`,
        "--story-section-gap": `${STORY_LAYOUT.sectionGap}px`,
        "--story-row-gap": `${STORY_LAYOUT.rowGap}px`,
        "--story-column-gap": `${STORY_LAYOUT.columnGap}px`,
        "--story-caption-gap": `${STORY_LAYOUT.captionGap}px`,
        "--story-caption-family": `var(--rl-type-${STORY_LAYOUT.captionType}-font-family)`,
        "--story-caption-size": `var(--rl-type-${STORY_LAYOUT.captionType}-font-size)`,
        "--story-caption-line-height": `var(--rl-type-${STORY_LAYOUT.captionType}-line-height)`,
        "--story-caption-weight": `var(--rl-type-${STORY_LAYOUT.captionType}-font-weight)`,
        "--story-text-family": `var(--rl-type-${STORY_LAYOUT.textType}-font-family)`,
        "--story-text-size": `calc(var(--rl-type-${STORY_LAYOUT.textType}-font-size) * ${props.options().scale / 100})`,
        "--story-text-line-height": `var(--rl-type-${STORY_LAYOUT.textType}-line-height)`,
        "--story-text-weight": `var(--rl-type-${STORY_LAYOUT.textType}-font-weight)`,
        "--story-text-color": `var(--rl-color-${STORY_LAYOUT.textColor.replace(".", "-")})`,
        "--story-caption-color": `var(--rl-color-${STORY_LAYOUT.captionColor.replace(".", "-")})`,
      }}
    >
      <Show when={props.options().locale} keyed>
        {(locale) => {
          // Built-in strings are read when a component renders, so a locale change re-renders the content.
          setCurrentLocale(locale);
          return (
            <div class="gallery-content" lang={locale}>
              <For each={props.variant().tree}>
                {(node, i) => <NodeView node={node} at={String(i())} ctx={ctx} />}
              </For>
            </div>
          );
        }}
      </Show>
    </div>
  );
}

// ---------- API pages and the coverage view ----------

const PLATFORM_NAMES = { web: "Web", slint: "Slint" } as const;

/** A status chip: `Web done`, `Slint planned`. The colour follows the status. */
export function StatusChip(props: { platform: keyof typeof PLATFORM_NAMES; status: string }) {
  return (
    <span class="gallery-chip" data-status={props.status} data-platform={props.platform}>
      {PLATFORM_NAMES[props.platform]} {props.status}
    </span>
  );
}

interface ApiRow {
  name: string;
  note: string;
  type: string;
  default: string;
  description: string;
}

interface ApiPage {
  id: string;
  name: string;
  category: string;
  tier: string;
  web: string;
  slint: string;
  description: string;
  excluded: string;
  notDone: string;
  props: ApiRow[];
  slots: ApiRow[];
  events: ApiRow[];
  controlled: string[];
  parts: string[];
  tsx: string;
  slintCode: string;
  theme: ApiTheme;
}

interface ApiTheme {
  slots: string[];
  base: { slot: string; classes: string }[];
  variants: { name: string; values: { value: string; slot: string; classes: string }[] }[];
  compound: { when: string; slot: string; classes: string }[];
  defaults: { name: string; value: string }[];
}

const API_PAGES = new Map<string, ApiPage>(
  (apiData as unknown as { pages: ApiPage[] }).pages.map((page) => [page.name, page] as const),
);

function ApiSection(props: { title: string; rows: ApiRow[]; columns: ("type" | "default")[] }) {
  return (
    <Show when={props.rows.length > 0}>
      <h3 class="gallery-api-sub">{props.title}</h3>
      <table class="gallery-table gallery-api-table">
        <tbody>
          <For each={props.rows}>
            {(row) => (
              <tr>
                <td>
                  <code>{row.name}</code>
                  <Show when={row.note}>
                    <div class="gallery-muted">{row.note}</div>
                  </Show>
                </td>
                <Show when={props.columns.includes("type")}>
                  <td>
                    <code>{row.type}</code>
                  </td>
                </Show>
                <Show when={props.columns.includes("default")}>
                  <td>
                    <code>{row.default}</code>
                  </td>
                </Show>
                <td>{row.description}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </Show>
  );
}

/** The theme of one component as tables: slots, base classes, variants, compound variants and defaults. */
function ThemeSection(props: { theme: ApiTheme }) {
  const row = (name: string, type: string, description: string): ApiRow => ({
    name,
    note: "",
    type,
    default: "",
    description,
  });
  return (
    <>
      <h3 class="gallery-api-sub">Theme</h3>
      <Show when={props.theme.slots.length > 0} fallback={<p class="gallery-muted">No theme.</p>}>
        <p>
          <For each={props.theme.slots}>
            {(slot) => <code class="gallery-api-part">{slot}</code>}
          </For>
        </p>
        <ApiSection
          title="Base classes"
          rows={props.theme.base.map((b) => row(b.slot, "", b.classes))}
          columns={[]}
        />
        <For each={props.theme.variants}>
          {(variant) => (
            <ApiSection
              title={variant.name}
              rows={variant.values.map((v) => row(v.value, v.slot, v.classes))}
              columns={["type"]}
            />
          )}
        </For>
        <ApiSection
          title="Compound variants"
          rows={props.theme.compound.map((c) => row(c.when, c.slot, c.classes))}
          columns={["type"]}
        />
        <ApiSection
          title="Defaults"
          rows={props.theme.defaults.map((d) => row(d.name, "", d.value))}
          columns={[]}
        />
      </Show>
    </>
  );
}

/** The API of one component, from the generated API page (the native gallery renders the same data). */
export function ApiDocs(props: { name: () => string | undefined }) {
  const page = createMemo(() => API_PAGES.get(props.name() ?? ""));
  return (
    <Show when={page()} keyed>
      {(api) => (
        <section class="gallery-api" aria-label={`${api.name} API`}>
          <header class="gallery-api-head">
            <h2 class="gallery-api-title">{api.name}</h2>
            <StatusChip platform="web" status={api.web} />
            <StatusChip platform="slint" status={api.slint} />
            <Show when={api.tier}>
              <span class="gallery-chip">{api.tier}</span>
            </Show>
            <span class="gallery-chip">{api.category}</span>
          </header>
          <p class="gallery-api-text">{api.description}</p>
          <Show when={api.excluded}>
            <p class="gallery-api-note">Excluded: {api.excluded}</p>
          </Show>
          <Show when={api.notDone}>
            <p class="gallery-api-note">{api.notDone}</p>
          </Show>

          <Show when={api.props.length > 0} fallback={<p class="gallery-muted">No props.</p>}>
            <ApiSection title="Props" rows={api.props} columns={["type", "default"]} />
          </Show>
          <ApiSection title="Slots" rows={api.slots} columns={[]} />
          <ApiSection title="Events" rows={api.events} columns={["type"]} />

          <Show when={api.controlled.length > 0}>
            <h3 class="gallery-api-sub">Controlled</h3>
            <ul class="gallery-api-list">
              <For each={api.controlled}>{(line) => <li>{line}</li>}</For>
            </ul>
          </Show>

          <Show when={api.parts.length > 0}>
            <h3 class="gallery-api-sub">Parts</h3>
            <p>
              <For each={api.parts}>{(part) => <code class="gallery-api-part">{part}</code>}</For>
            </p>
          </Show>

          <Show when={api.tsx || api.slintCode}>
            <h3 class="gallery-api-sub">Usage</h3>
            <div class="gallery-api-code">
              <Show when={api.tsx}>
                <div>
                  <div class="gallery-muted">Solid</div>
                  <pre>{api.tsx}</pre>
                </div>
              </Show>
              <Show when={api.slintCode}>
                <div>
                  <div class="gallery-muted">Slint</div>
                  <pre>{api.slintCode}</pre>
                </div>
              </Show>
            </div>
          </Show>

          <ThemeSection theme={api.theme} />
        </section>
      )}
    </Show>
  );
}

type CoverageFilter = "all" | "todo" | "slint-missing" | "web-missing" | "no-story" | "done";

const COVERAGE_FILTERS: { id: CoverageFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "todo", label: "Not done on a platform" },
  { id: "slint-missing", label: "Slint missing" },
  { id: "web-missing", label: "Web missing" },
  { id: "no-story", label: "No story yet" },
  { id: "done", label: "Done on both" },
];

function isDone(status: string): boolean {
  return status === "done" || status === "excluded";
}

function matchesFilter(component: ComponentSpec, filter: CoverageFilter): boolean {
  const { web, slint } = component.platforms;
  switch (filter) {
    case "todo":
      return !isDone(web) || !isDone(slint);
    case "slint-missing":
      return !isDone(slint);
    case "web-missing":
      return !isDone(web);
    case "no-story":
      return !STORIES_BY_COMPONENT.has(component.name);
    case "done":
      return isDone(web) && isDone(slint);
    default:
      return true;
  }
}

/** Every spec component with its status on both platforms, whether it has a story, and the gap. */
export function Coverage(props: { onOpen: (id: string) => void }) {
  const [filter, setFilter] = createSignal<CoverageFilter>("todo");
  const [query, setQuery] = createSignal("");
  const rows = createMemo(() => {
    const q = query().trim().toLowerCase();
    return COMPONENT_LIST.filter(
      (component) =>
        matchesFilter(component, filter()) &&
        (q === "" || component.name.toLowerCase().includes(q) || component.category.includes(q)),
    ).sort((a, b) => (a.tier ?? 99) - (b.tier ?? 99) || a.name.localeCompare(b.name));
  });
  const total = COMPONENT_LIST.length;
  const count = (test: (c: ComponentSpec) => boolean) => COMPONENT_LIST.filter(test).length;
  const summary = [
    { label: "Components in the spec", value: total },
    {
      label: "Done on both",
      value: count((c) => isDone(c.platforms.web) && isDone(c.platforms.slint)),
    },
    { label: "Slint missing", value: count((c) => !isDone(c.platforms.slint)) },
    { label: "Web missing", value: count((c) => !isDone(c.platforms.web)) },
    { label: "With a story", value: STORIES_BY_COMPONENT.size },
  ];
  return (
    <section class="gallery-coverage" aria-label="Coverage">
      <h1 class="gallery-foundation-title">Coverage</h1>
      <p class="gallery-api-text">
        Every component in the spec, with where it is on Web and on Slint. Open a row for its API
        and, when it has one, its story.
      </p>
      <ul class="gallery-summary">
        <For each={summary}>
          {(item) => (
            <li class="gallery-summary-card">
              <strong>{item.value}</strong>
              <span class="gallery-muted">{item.label}</span>
            </li>
          )}
        </For>
      </ul>
      <div class="gallery-coverage-controls">
        <label class="gallery-field">
          Show
          <select
            class="gallery-select"
            value={filter()}
            onChange={(event: Event) =>
              setFilter((event.currentTarget as HTMLSelectElement).value as CoverageFilter)
            }
          >
            <For each={COVERAGE_FILTERS}>
              {(item) => <option value={item.id}>{item.label}</option>}
            </For>
          </select>
        </label>
        <label class="gallery-field">
          Search
          <input
            class="gallery-select"
            type="search"
            placeholder="Component or category"
            value={query()}
            onInput={(event: Event) => setQuery((event.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <span class="gallery-muted">{rows().length} shown</span>
      </div>
      <table class="gallery-table gallery-coverage-table">
        <thead>
          <tr>
            <th>Component</th>
            <th>Category</th>
            <th>Tier</th>
            <th>Web</th>
            <th>Slint</th>
            <th>Story</th>
          </tr>
        </thead>
        <tbody>
          <For each={rows()}>
            {(component) => (
              <tr>
                <td>
                  <button
                    type="button"
                    class="gallery-link-button"
                    onClick={() => props.onOpen(`components/${slugOf(component.name)}`)}
                  >
                    {component.name}
                  </button>
                </td>
                <td>{component.category}</td>
                <td>{component.tier ?? ""}</td>
                <td>
                  <StatusChip platform="web" status={component.platforms.web} />
                </td>
                <td>
                  <StatusChip platform="slint" status={component.platforms.slint} />
                </td>
                <td>{STORIES_BY_COMPONENT.has(component.name) ? "yes" : "no"}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </section>
  );
}
