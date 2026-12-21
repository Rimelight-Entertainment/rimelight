import { For, Show, createMemo, createSignal } from "solid-js";
import { RLBadge } from "@rimelight/ui/components/badge/RLBadge.tsx";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLCheckbox } from "@rimelight/ui/components/checkbox/RLCheckbox.tsx";
import { RLHeader } from "@rimelight/ui/components/header/RLHeader.tsx";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import { RLLabel } from "@rimelight/ui/components/label/RLLabel.tsx";
import { RLSelect } from "@rimelight/ui/components/select/RLSelect.tsx";
import { RLSidebar } from "@rimelight/ui/components/sidebar/RLSidebar.tsx";
import { RLSlider } from "@rimelight/ui/components/slider/RLSlider.tsx";
import { Foundation } from "./foundations.tsx";
import {
  COVERAGE_ID,
  DEFAULT_ENTRY_ID,
  ENTRIES,
  SPECS,
  LOCALES,
  SECTIONS,
  THEMES,
  VIEWPORTS,
  findEntry,
  queryFor,
  type Entry,
  type GalleryState,
  type Locale,
  type PropValues,
  type StageOptions,
  type Theme,
  type Viewport,
} from "./model.ts";
import { PropsPanel } from "./props-panel.tsx";
import { ApiDocs, Coverage, Stage } from "./story.tsx";

export interface AppProps {
  /** The request path; the stories frame renders every path. */
  path: string;
  /** Read from the URL on the server and in the browser, so both render the same first frame. */
  initial: GalleryState;
}

const FALLBACK_ENTRY = findEntry(DEFAULT_ENTRY_ID) ?? ENTRIES[0];

const specOf = (item: Entry) => (item.component ? SPECS.get(item.component) : undefined);

/** The status dot colour of a platform: done, in progress, planned or excluded. */
const DOT_COLOR: Record<string, "success" | "warning" | "error" | "neutral"> = {
  done: "success",
  "in-progress": "warning",
  planned: "error",
  excluded: "neutral",
};
const dotColor = (status: string) => DOT_COLOR[status] ?? "neutral";

function omitKey(values: PropValues, name: string): PropValues {
  const next = { ...values };
  delete next[name];
  return next;
}

export default function App(props: AppProps) {
  const [state, setState] = createSignal<GalleryState>(props.initial);
  // Prop overrides from the panel. They are not part of the URL and reset when the story or variant changes.
  const [overrides, setOverrides] = createSignal<PropValues>({});
  // The sidebar's component filter: text, and only the components that are not done on a platform.
  const [navQuery, setNavQuery] = createSignal("");
  const [navTodoOnly, setNavTodoOnly] = createSignal(false);
  const navItems = (section: string) => {
    const q = navQuery().trim().toLowerCase();
    return ENTRIES.filter((item) => item.section === section).filter((item) => {
      if (section !== "components") return true;
      const spec = item.component ? SPECS.get(item.component) : undefined;
      if (navTodoOnly() && spec && spec.platforms.web === "done" && spec.platforms.slint === "done")
        return false;
      return q === "" || item.title.toLowerCase().includes(q);
    });
  };

  // Writes happen in event handlers only (Solid 2 forbids writes in owned scopes).
  const update = (patch: Partial<GalleryState>) => {
    const next = { ...state(), ...patch };
    setState(next);
    window.history.replaceState(null, "", `${props.path}${queryFor(next)}`);
  };

  const entry = createMemo<Entry>(() => findEntry(state().story) ?? FALLBACK_ENTRY!);
  const variant = createMemo(
    () => entry().variants.find((v) => v.id === state().variant) ?? entry().variants[0]!,
  );
  const stageKey = createMemo(() => `${entry().id}|${variant().id}`);
  const options = createMemo<StageOptions>(() => {
    const s = state();
    return {
      theme: s.theme,
      locale: s.locale,
      viewport: s.viewport,
      scale: s.scale,
      motion: s.motion,
      chrome: s.chrome,
    };
  });

  const selectEntry = (id: string) => {
    const next = findEntry(id);
    if (!next) return;
    setOverrides({});
    update({ story: next.id, variant: next.variants[0]?.id ?? "default" });
  };
  const selectVariant = (id: string) => {
    setOverrides({});
    update({ variant: id });
  };

  const foundationSlug = () => entry().id.split("/")[1] ?? "";

  return (
    <div class="gallery" data-chrome={state().chrome ? "on" : "off"}>
      <RLHeader
        class="gallery-toolbar"
        aria-label="Gallery toolbar"
        leadingSlot={<span>Rimelight gallery</span>}
        trailingSlot={
          <div class="gallery-controls">
            <RLLabel for="gallery-theme">Theme</RLLabel>
            <RLSelect
              id="gallery-theme"
              size="sm"
              items={[...THEMES]}
              value={state().theme}
              onChange={(event) => update({ theme: event.currentTarget.value as Theme })}
            />
            <RLLabel for="gallery-locale">Locale</RLLabel>
            <RLSelect
              id="gallery-locale"
              size="sm"
              items={[...LOCALES]}
              value={state().locale}
              onChange={(event) => update({ locale: event.currentTarget.value as Locale })}
            />
            <RLLabel for="gallery-viewport">Viewport</RLLabel>
            <RLSelect
              id="gallery-viewport"
              size="sm"
              items={[...VIEWPORTS]}
              value={state().viewport}
              onChange={(event) => update({ viewport: event.currentTarget.value as Viewport })}
            />
            <RLLabel>Text scale</RLLabel>
            <RLSlider
              aria-label="Text scale"
              min={100}
              max={200}
              step={5}
              value={state().scale}
              onUpdateValue={(value) => update({ scale: value })}
            />
            <RLBadge variant="outline" size="sm">
              {state().scale}%
            </RLBadge>
            <RLCheckbox
              size="sm"
              label="Reduced motion"
              checked={state().motion === "reduced"}
              onUpdateChecked={(checked) => update({ motion: checked ? "reduced" : "full" })}
            />
            <RLCheckbox
              size="sm"
              label="Chrome"
              checked={state().chrome}
              onUpdateChecked={(checked) => update({ chrome: checked })}
            />
            <RLButton
              variant="link"
              size="sm"
              href={`${props.path}${queryFor(state())}&ssr=off`}
              localize={false}
            >
              Client only
            </RLButton>
          </div>
        }
      />

      <div class="gallery-body">
        <Show when={state().chrome}>
          <RLSidebar logo="Stories" aria-label="Stories">
            <For each={SECTIONS}>
              {(section) => (
                <div class="gallery-section">
                  <RLLabel size="xs">{section.title}</RLLabel>
                  <Show when={section.id === "components"}>
                    <RLInput
                      type="search"
                      size="sm"
                      placeholder="Filter components"
                      value={navQuery()}
                      onInput={(event: InputEvent & { currentTarget: HTMLInputElement }) =>
                        setNavQuery(event.currentTarget.value)
                      }
                    />
                    <RLCheckbox
                      size="sm"
                      label="Not done yet"
                      checked={navTodoOnly()}
                      onUpdateChecked={(checked) => setNavTodoOnly(checked)}
                    />
                  </Show>
                  <For
                    each={navItems(section.id)}
                    fallback={<RLLabel size="xs">Nothing here yet.</RLLabel>}
                  >
                    {(item) => (
                      <RLButton
                        variant="ghost"
                        size="sm"
                        block
                        justify="start"
                        active={item.id === entry().id}
                        activeVariant="solid"
                        onClick={() => selectEntry(item.id)}
                        trailingSlot={
                          <Show when={specOf(item)}>
                            {(spec) => (
                              <span class="gallery-nav-dots" aria-hidden="true">
                                <RLBadge
                                  size="xs"
                                  shape="pill"
                                  color={dotColor(spec().platforms.web)}
                                />
                                <RLBadge
                                  size="xs"
                                  shape="pill"
                                  color={dotColor(spec().platforms.slint)}
                                />
                              </span>
                            )}
                          </Show>
                        }
                      >
                        {item.title}
                      </RLButton>
                    )}
                  </For>
                </div>
              )}
            </For>
          </RLSidebar>
        </Show>

        <main class="gallery-main">
          <Show when={entry().id !== COVERAGE_ID} fallback={<Coverage onOpen={selectEntry} />}>
            <Show
              when={entry().section === "foundations" || entry().section === "overview"}
              fallback={
                <div class="gallery-workspace">
                  <Show when={state().chrome}>
                    <header class="gallery-story-head">
                      <h1 class="gallery-foundation-title">{entry().title}</h1>
                      <code class="gallery-muted">{entry().id}</code>
                      <nav class="gallery-variants" aria-label="Variants" hidden={entry().apiOnly}>
                        <For each={entry().variants}>
                          {(item) => (
                            <RLButton
                              size="sm"
                              shape="pill"
                              variant="outline"
                              active={item.id === variant().id}
                              activeVariant="solid"
                              onClick={() => selectVariant(item.id)}
                            >
                              {item.title}
                            </RLButton>
                          )}
                        </For>
                      </nav>
                    </header>
                  </Show>

                  <Show when={!entry().apiOnly}>
                    <div class="gallery-stage-row">
                      <div class="gallery-stage-frame">
                        <Show when={stageKey()} keyed>
                          {(_key) => (
                            <Stage
                              story={() => entry()}
                              variant={() => variant()}
                              options={options}
                              overrides={overrides}
                            />
                          )}
                        </Show>
                      </div>
                      <Show when={state().chrome && entry().component}>
                        <PropsPanel
                          component={() => entry().component}
                          variant={variant}
                          overrides={overrides}
                          onOverride={(name, value) =>
                            setOverrides((current) => ({ ...current, [name]: value }))
                          }
                          onReset={(name) => setOverrides((current) => omitKey(current, name))}
                          onResetAll={() => setOverrides({})}
                        />
                      </Show>
                    </div>
                  </Show>
                  <Show when={entry().component}>
                    <ApiDocs name={() => entry().component} />
                  </Show>
                </div>
              }
            >
              <Foundation slug={foundationSlug()} />
            </Show>
          </Show>
        </main>
      </div>
    </div>
  );
}
