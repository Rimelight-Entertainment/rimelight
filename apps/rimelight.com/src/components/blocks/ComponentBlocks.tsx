import { type Component, For, Show, createMemo } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { BaseBlock } from "@rimelight/cms/blocks";
import {
  componentPartNames,
  findComponent,
  loadDocsBundle,
  typeText,
  type DocsBundle,
  type DocsComponent,
  type DocsProp,
} from "#docs/bundle";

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

const kebabName = (name: string): string =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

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

const PropsTable: Component<{ props: DocsProp[] }> = (p) => (
  <div class="overflow-x-auto">
    <table class={tableClass}>
      <thead>
        <tr class="border-b border-default">
          <th class={headClass}>Name</th>
          <th class={headClass}>Type</th>
          <th class={headClass}>Default</th>
          <th class={headClass}>Platforms</th>
          <th class={headClass}>Description</th>
        </tr>
      </thead>
      <tbody>
        <For each={p.props}>
          {(prop) => (
            <tr class="border-b border-default/50">
              <td class={cellClass}>
                <span class="font-mono text-sm">{prop.name}</span>
                <div class="font-mono text-xs text-muted">{kebabName(prop.name)}</div>
              </td>
              <td class={cellClass}>
                <span class="font-mono text-xs text-muted">{typeText(prop.type)}</span>
              </td>
              <td class={cellClass}>
                <span class="font-mono text-xs text-muted">
                  {prop.default === undefined ? "—" : JSON.stringify(prop.default)}
                </span>
              </td>
              <td class={cellClass}>
                <span class="text-xs text-muted">{(prop.platforms ?? []).join(", ") || "all"}</span>
              </td>
              <td class={cellClass}>{prop.description || "—"}</td>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  </div>
);

export const ComponentApiBlock: Component<ReferenceBlockProps> = (props) => {
  const sections = () => optionList(props.block.props?.["sections"]);
  const hide = () => optionList(props.block.props?.["hide"]);
  const show = () => optionList(props.block.props?.["show"]);
  const wants = (section: string) => sections().length === 0 || sections().includes(section);
  return (
    <ComponentRef
      block={props.block}
      render={(c) => {
        const visibleProps = () =>
          c.props.filter((p) => {
            if (show().length > 0) return show().includes(p.name);
            return !hide().includes(p.name);
          });
        return (
          <div class="component-api">
            <Show when={wants("props")}>
              <div class="mb-6">
                <h3 class={sectionTitle}>Props</h3>
                <Show
                  when={visibleProps().length > 0}
                  fallback={<p class={missingClass}>No props to display.</p>}
                >
                  <PropsTable props={visibleProps()} />
                </Show>
              </div>
            </Show>
            <Show when={wants("slots") && (c.slots ?? []).length > 0}>
              <div class="mb-6">
                <h3 class={sectionTitle}>Slots</h3>
                <table class={tableClass}>
                  <thead>
                    <tr class="border-b border-default">
                      <th class={headClass}>Slot</th>
                      <th class={headClass}>Part</th>
                      <th class={headClass}>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={c.slots ?? []}>
                      {(slot) => (
                        <tr class="border-b border-default/50">
                          <td class={cellClass}>
                            <span class="font-mono text-sm">{slot.name}</span>
                          </td>
                          <td class={cellClass}>{slot.part ?? "—"}</td>
                          <td class={cellClass}>{slot.description || "—"}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
            <Show when={wants("events") && (c.events ?? []).length > 0}>
              <div class="mb-6">
                <h3 class={sectionTitle}>Events</h3>
                <table class={tableClass}>
                  <thead>
                    <tr class="border-b border-default">
                      <th class={headClass}>Event</th>
                      <th class={headClass}>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={c.events ?? []}>
                      {(ev) => (
                        <tr class="border-b border-default/50">
                          <td class={cellClass}>
                            <span class="font-mono text-sm">{ev.name}</span>
                          </td>
                          <td class={cellClass}>{ev.description || "—"}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
            <Show when={wants("model") && (c.model ?? []).length > 0}>
              <div class="mb-6">
                <h3 class={sectionTitle}>Models</h3>
                <ul class="list-disc pl-5 text-sm">
                  <For each={c.model ?? []}>{(m) => <li class="font-mono">{m.name}</li>}</For>
                </ul>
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
