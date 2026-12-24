import { type Component, For, Show, createMemo, createSignal } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { BaseBlock } from "#content/types/blocks";
import {
  componentPartNames,
  componentSlug,
  findComponent,
  loadDocsBundle,
  type DocsBundle,
  type DocsComponent,
} from "#docs/bundle";
import { RLTable } from "@rimelight/ui/components/table/RLTable.tsx";
import apiData from "@rimelight/design/api.json";

/**
 * The component reference blocks (packages/design README 4.10). Each stores only a component name
 * and options. Everything shown is read from the design docs bundle at render time, so a change to
 * a component's spec changes its docs with no edit to the page.
 */

interface ReferenceBlockProps {
  block: BaseBlock;
  locale?: string;
}

const optionList = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(String).filter((v) => v.length > 0) : [];

const sectionTitle = "text-lg font-semibold text-highlighted mb-3";
const tableClass = "w-full text-sm border-collapse";
const headClass = "text-left py-2 px-3 font-semibold";
const cellClass = "py-2 px-3 align-top";
const missingClass = "text-sm italic text-muted";

/** The bundle, loaded once; undefined while it loads. */
function useBundle() {
  return createMemo<DocsBundle | undefined>(async () => loadDocsBundle(), {
    loadingValue: undefined,
    ssrSource: "client",
  });
}

/** Resolves the block's `component` against the bundle and renders it, or says it is unknown. */
const ComponentRef: Component<{
  block: BaseBlock;
  render: (component: DocsComponent, bundle: DocsBundle) => JSX.Element;
}> = (props) => {
  const bundle = useBundle();
  const name = () => String(props.block.props?.["component"] ?? "");
  const found = () => {
    const b = bundle();
    return b ? findComponent(b, name()) : undefined;
  };
  return (
    <Show when={bundle()} fallback={<div class="h-24" />}>
      <Show
        when={found()}
        fallback={<p class="text-sm text-danger">Unknown component: {name() || "(none)"}</p>}
      >
        {props.render(found()!, bundle()!)}
      </Show>
    </Show>
  );
};

const PlatformBadges: Component<{ platforms: Record<string, string> }> = (props) => (
  <div class="flex flex-wrap gap-2">
    <For each={Object.entries(props.platforms)}>
      {([platform, status]) => (
        <span class="rounded-full border border-default px-2.5 py-0.5 text-xs text-muted">
          {platform}: {status}
        </span>
      )}
    </For>
  </div>
);

export const ComponentHeaderBlock: Component<ReferenceBlockProps> = (props) => (
  <ComponentRef
    block={props.block}
    render={(c, b) => (
      <div class="component-header mb-6">
        <h2 class="font-mono text-2xl font-semibold text-highlighted">{c.name}</h2>
        <Show when={c.description}>
          <p class="mt-2 text-muted">{c.description}</p>
        </Show>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <Show when={c.category}>
            <span class="rounded-md bg-elevated px-2 py-0.5 text-xs text-muted">{c.category}</span>
          </Show>
          <PlatformBadges platforms={c.platforms} />
          <span class="text-xs text-muted">Design system {b.version}</span>
        </div>
        <Show when={c.excluded !== null}>
          <p class="mt-3 text-sm text-muted">
            Not on {c.excluded?.platform}: {c.excluded?.reason}
          </p>
        </Show>
      </div>
    )}
  />
);

interface ApiRow {
  name: string;
  type: string;
  default: string;
  description: string;
}

interface ApiTheme {
  slots: string[];
  base: { slot: string; classes: string }[];
  variants: { name: string; values: { value: string; slot: string; classes: string }[] }[];
  compound: { when: string; slot: string; classes: string }[];
  defaults: { name: string; value: string }[];
}

interface ApiPage {
  name: string;
  props: ApiRow[];
  slots: ApiRow[];
  events: ApiRow[];
  theme: ApiTheme;
}

/** The display-ready API pages (packages/design generated/api.json), the data both galleries render. */
const API_PAGES = new Map<string, ApiPage>(
  (apiData as unknown as { pages: ApiPage[] }).pages.map((page) => [page.name, page] as const),
);

const ApiRows: Component<{ rows: ApiRow[]; columns: ("type" | "default")[] }> = (p) => (
  <RLTable
    data={p.rows}
    columns={[
      { id: "name", field: "name", header: "Name", sortable: true },
      ...(p.columns.includes("type")
        ? [{ id: "type", field: "type", header: "Type", sortable: true }]
        : []),
      ...(p.columns.includes("default")
        ? [{ id: "default", field: "default", header: "Default", sortable: true }]
        : []),
      { id: "description", field: "description", header: "Description", sortable: true },
    ]}
  />
);

/** The component's theme (slots, base, variants, compound variants, defaults) as tables, collapsed past a height. */
const ThemeConfig: Component<{ theme: ApiTheme | undefined }> = (props) => {
  const [expanded, setExpanded] = createSignal(false);
  return (
    <Show
      when={props.theme && props.theme.slots.length > 0 ? props.theme : undefined}
      fallback={<p class={missingClass}>No theme data available.</p>}
    >
      {(theme) => (
        <div class="relative border border-default rounded-lg overflow-hidden">
          <div class={expanded() ? "p-4" : "max-h-60 overflow-hidden p-4"}>
            <div class="mb-4">
              <h4 class="mb-2 font-semibold">Slots</h4>
              <p class="font-mono text-sm">{theme().slots.join(", ")}</p>
            </div>
            <Show when={theme().base.length > 0}>
              <h4 class="mb-2 font-semibold">Base classes</h4>
              <RLTable
                data={theme().base}
                columns={[
                  { id: "slot", field: "slot", header: "Slot", sortable: true },
                  { id: "classes", field: "classes", header: "Classes", sortable: true },
                ]}
              />
            </Show>
            <For each={theme().variants}>
              {(variant) => (
                <div class="mt-4">
                  <h4 class="mb-2 font-semibold">{variant.name}</h4>
                  <RLTable
                    data={variant.values}
                    columns={[
                      { id: "value", field: "value", header: "Value", sortable: true },
                      { id: "slot", field: "slot", header: "Slot", sortable: true },
                      { id: "classes", field: "classes", header: "Classes", sortable: true },
                    ]}
                  />
                </div>
              )}
            </For>
            <Show when={theme().compound.length > 0}>
              <h4 class="mb-2 mt-4 font-semibold">Compound variants</h4>
              <RLTable
                data={theme().compound}
                columns={[
                  { id: "when", field: "when", header: "When", sortable: true },
                  { id: "slot", field: "slot", header: "Slot", sortable: true },
                  { id: "classes", field: "classes", header: "Classes", sortable: true },
                ]}
              />
            </Show>
            <Show when={theme().defaults.length > 0}>
              <h4 class="mb-2 mt-4 font-semibold">Defaults</h4>
              <RLTable
                data={theme().defaults}
                columns={[
                  { id: "name", field: "name", header: "Variant", sortable: true },
                  { id: "value", field: "value", header: "Value", sortable: true },
                ]}
              />
            </Show>
          </div>
          <div class="flex justify-center border-t border-default py-2">
            <button
              type="button"
              class="cursor-pointer rounded-md border border-default px-3 py-1 text-xs font-semibold"
              onClick={() => setExpanded(!expanded())}
            >
              {expanded() ? "Hide theme config" : "Show theme config"}
            </button>
          </div>
        </div>
      )}
    </Show>
  );
};

interface ChangelogRelease {
  tag?: string;
  commits?: Array<{ sha?: string; message?: string }>;
}

/** The commits that touched the component, grouped by release, from the GitHub changelog endpoint. */
const Changelog: Component<{ component: DocsComponent }> = (props) => {
  const releases = createMemo<ChangelogRelease[] | null | undefined>(
    async () => {
      try {
        const res = await fetch(
          `/api/github/changelog?component=${componentSlug(props.component.name)}`,
        );
        if (!res.ok) return null;
        const data = await res.json();
        return Array.isArray(data) ? (data as ChangelogRelease[]) : [];
      } catch {
        return null;
      }
    },
    { loadingValue: undefined, ssrSource: "client" },
  );
  return (
    <Show when={releases() !== undefined} fallback={<div class="h-16" />}>
      <Show
        when={releases() !== null}
        fallback={<p class={missingClass}>Failed to load the changelog.</p>}
      >
        <Show
          when={(releases() ?? []).length > 0}
          fallback={<p class={missingClass}>No recent changes found.</p>}
        >
          <div class="flex flex-col">
            <For each={releases() ?? []}>
              {(release) => (
                <div class="mb-4">
                  <Show when={release.tag}>
                    <div class="mb-2 text-sm font-medium text-highlighted">
                      <span class="inline-flex items-center rounded border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                        {release.tag === "unreleased" ? "Soon" : release.tag}
                      </span>
                    </div>
                  </Show>
                  <For each={release.commits ?? []}>
                    {(commit) => (
                      <div class="flex items-start gap-2 py-1 text-sm">
                        <a
                          href={`https://github.com/Rimelight-Entertainment/rimelight/commit/${commit.sha}`}
                          target="_blank"
                          rel="noreferrer"
                          class="shrink-0 rounded border border-default bg-muted px-1.5 py-0.5 font-mono text-xs text-muted hover:text-highlighted"
                        >
                          {commit.sha ? commit.sha.slice(0, 7) : ""}
                        </a>
                        <span class="pt-0.5 text-sm leading-snug text-muted">{commit.message}</span>
                      </div>
                    )}
                  </For>
                </div>
              )}
            </For>
          </div>
        </Show>
      </Show>
    </Show>
  );
};

export const ComponentApiBlock: Component<ReferenceBlockProps> = (props) => {
  const sections = () => optionList(props.block.props?.["sections"]);
  const hide = () => optionList(props.block.props?.["hide"]);
  const show = () => optionList(props.block.props?.["show"]);
  const wants = (section: string) => sections().length === 0 || sections().includes(section);
  // Theme and changelog are only shown when the block asks for them.
  const asked = (section: string) => sections().includes(section);
  return (
    <ComponentRef
      block={props.block}
      render={(c) => {
        const api = () => API_PAGES.get(c.name);
        const visibleRows = (rows: ApiRow[]) =>
          rows.filter((r) => {
            if (show().length > 0) return show().includes(r.name);
            return !hide().includes(r.name);
          });
        return (
          <div class="component-api">
            <Show when={api()}>
              {(page) => (
                <>
                  <Show when={wants("props")}>
                    <div class="mb-6">
                      <h3 class={sectionTitle}>Props</h3>
                      <Show
                        when={visibleRows(page().props).length > 0}
                        fallback={<p class={missingClass}>No props to display.</p>}
                      >
                        <ApiRows rows={visibleRows(page().props)} columns={["type", "default"]} />
                      </Show>
                    </div>
                  </Show>
                  <Show when={wants("slots") && page().slots.length > 0}>
                    <div class="mb-6">
                      <h3 class={sectionTitle}>Slots</h3>
                      <ApiRows rows={page().slots} columns={[]} />
                    </div>
                  </Show>
                  <Show when={wants("events") && page().events.length > 0}>
                    <div class="mb-6">
                      <h3 class={sectionTitle}>Events</h3>
                      <ApiRows rows={page().events} columns={["type"]} />
                    </div>
                  </Show>
                </>
              )}
            </Show>
            <Show when={wants("model") && (c.model ?? []).length > 0}>
              <div class="mb-6">
                <h3 class={sectionTitle}>Models</h3>
                <ul class="list-disc pl-5 text-sm">
                  <For each={c.model ?? []}>{(m) => <li class="font-mono">{m.name}</li>}</For>
                </ul>
              </div>
            </Show>
            <Show when={asked("theme")}>
              <div class="mb-6">
                <h3 class={sectionTitle}>Theme</h3>
                <ThemeConfig theme={api()?.theme} />
              </div>
            </Show>
            <Show when={asked("changelog")}>
              <div class="mb-6">
                <h3 class={sectionTitle}>Changelog</h3>
                <Changelog component={c} />
              </div>
            </Show>
          </div>
        );
      }}
    />
  );
};

export const ComponentExamplesBlock: Component<ReferenceBlockProps> = (props) => {
  const storyIds = () => optionList(props.block.props?.["stories"]);
  return (
    <ComponentRef
      block={props.block}
      render={(c) => {
        const stories = () =>
          c.stories.filter((s) => storyIds().length === 0 || storyIds().includes(s.id));
        return (
          <div class="component-examples mb-6">
            <h3 class={sectionTitle}>Examples</h3>
            <Show when={stories().length > 0}>
              <For each={stories()}>
                {(story) => (
                  <div class="mb-4">
                    <div class="font-medium">{story.title ?? story.id}</div>
                    <Show when={story.description}>
                      <p class="text-sm text-muted">{story.description}</p>
                    </Show>
                  </div>
                )}
              </For>
            </Show>
            <div class="grid gap-4 md:grid-cols-2">
              <div>
                <div class="mb-1 text-xs font-semibold uppercase text-muted">TSX (web)</div>
                <pre class="overflow-x-auto rounded-lg bg-elevated p-3 text-xs">
                  <code>{c.snippets.tsx}</code>
                </pre>
              </div>
              <div>
                <div class="mb-1 text-xs font-semibold uppercase text-muted">.slint</div>
                <pre class="overflow-x-auto rounded-lg bg-elevated p-3 text-xs">
                  <code>{c.snippets.slint}</code>
                </pre>
              </div>
            </div>
          </div>
        );
      }}
    />
  );
};

export const ComponentAnatomyBlock: Component<ReferenceBlockProps> = (props) => {
  const only = () => optionList(props.block.props?.["parts"]);
  return (
    <ComponentRef
      block={props.block}
      render={(c) => {
        const parts = () =>
          componentPartNames(c).filter((p) => only().length === 0 || only().includes(p));
        const variants = () => Object.entries(c.theme?.variants ?? {});
        return (
          <div class="component-anatomy mb-6">
            <h3 class={sectionTitle}>Anatomy</h3>
            <Show
              when={parts().length > 0}
              fallback={<p class={missingClass}>No parts to display.</p>}
            >
              <ul class="flex flex-wrap gap-2">
                <For each={parts()}>
                  {(part) => (
                    <li class="rounded-md border border-default px-2 py-1 font-mono text-xs">
                      {part}
                    </li>
                  )}
                </For>
              </ul>
            </Show>
            <Show when={variants().length > 0}>
              <div class="mt-4">
                <h4 class="mb-2 font-semibold">Variants</h4>
                <ul class="text-sm">
                  <For each={variants()}>
                    {([axis, options]) => (
                      <li>
                        <span class="font-mono">{axis}</span>:{" "}
                        <span class="text-muted">{Object.keys(options as object).join(", ")}</span>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </Show>
          </div>
        );
      }}
    />
  );
};

/** Renders a spec note (keyboard, a11y or guidance). Strings as text, arrays and objects as lists. */
const SpecNote: Component<{ value: unknown }> = (props) => {
  const entries = (): Array<[string, unknown]> => {
    const v = props.value;
    if (Array.isArray(v)) return v.map((item, i) => [String(i + 1), item]);
    if (v && typeof v === "object") return Object.entries(v as Record<string, unknown>);
    return [];
  };
  return (
    <Show
      when={typeof props.value === "string"}
      fallback={
        <ul class="space-y-1 text-sm">
          <For each={entries()}>
            {([key, value]) => (
              <li>
                <span class="font-mono text-muted">{key}</span>{" "}
                {typeof value === "string" ? value : JSON.stringify(value)}
              </li>
            )}
          </For>
        </ul>
      }
    >
      <p class="text-sm">{props.value as string}</p>
    </Show>
  );
};

export const ComponentA11yBlock: Component<ReferenceBlockProps> = (props) => (
  <ComponentRef
    block={props.block}
    render={(c) => (
      <div class="component-a11y mb-6">
        <h3 class={sectionTitle}>Keyboard and accessibility</h3>
        <Show
          when={c.keyboard !== undefined || c.a11y !== undefined}
          fallback={
            <p class={missingClass}>
              No keyboard or accessibility notes are in the design spec yet.
            </p>
          }
        >
          <Show when={c.keyboard !== undefined}>
            <h4 class="mb-2 font-semibold">Keyboard</h4>
            <SpecNote value={c.keyboard} />
          </Show>
          <Show when={c.a11y !== undefined}>
            <h4 class="mb-2 mt-4 font-semibold">Accessibility</h4>
            <SpecNote value={c.a11y} />
          </Show>
        </Show>
      </div>
    )}
  />
);

export const ComponentGuidanceBlock: Component<ReferenceBlockProps> = (props) => (
  <ComponentRef
    block={props.block}
    render={(c) => (
      <div class="component-guidance mb-6">
        <h3 class={sectionTitle}>Guidance</h3>
        <Show
          when={c.guidance !== undefined}
          fallback={<p class={missingClass}>No design guidance is in the design spec yet.</p>}
        >
          <SpecNote value={c.guidance} />
        </Show>
      </div>
    )}
  />
);

/** A token value as text: scalars as they are, composite values as JSON. */
const tokenValueText = (value: unknown): string =>
  value === undefined ? "—" : typeof value === "string" ? value : JSON.stringify(value);

/** Design tokens from the bundle, filtered by name prefix (`color.`, `radius.`). */
export const TokenTableBlock: Component<ReferenceBlockProps> = (props) => {
  const bundle = useBundle();
  const prefix = () => String(props.block.props?.["prefix"] ?? "");
  const rows = () => {
    const b = bundle();
    if (!b) return [];
    return Object.entries(b.tokens).filter(([name]) => name.startsWith(prefix()));
  };
  return (
    <Show when={bundle()} fallback={<div class="h-24" />}>
      <div class="token-table mb-6 overflow-x-auto">
        <table class={tableClass}>
          <thead>
            <tr class="border-b border-default">
              <th class={headClass}>Token</th>
              <th class={headClass}>Type</th>
              <th class={headClass}>Value</th>
            </tr>
          </thead>
          <tbody>
            <For each={rows()}>
              {([name, token]) => (
                <tr class="border-b border-default/50">
                  <td class={cellClass}>
                    <span class="font-mono text-xs">{name}</span>
                  </td>
                  <td class={cellClass}>
                    <span class="text-xs text-muted">{token.$type ?? "—"}</span>
                  </td>
                  <td class={cellClass}>
                    <span class="font-mono text-xs">{tokenValueText(token.$value)}</span>
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </Show>
  );
};

/** The Rimelight icon set from the bundle, filtered by name. */
export const IconBrowserBlock: Component<ReferenceBlockProps> = (props) => {
  const bundle = useBundle();
  const filter = () => String(props.block.props?.["filter"] ?? "").toLowerCase();
  const names = () => {
    const b = bundle();
    if (!b) return [];
    return b.icons.names.filter((n) => n.includes(filter()));
  };
  return (
    <Show when={bundle()} fallback={<div class="h-24" />}>
      <ul class="icon-browser mb-6 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <For each={names()}>
          {(name) => <li class="rounded-md border border-default px-2 py-1 font-mono">{name}</li>}
        </For>
      </ul>
    </Show>
  );
};
