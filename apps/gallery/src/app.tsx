import { For, Show, createMemo, createSignal } from "solid-js";
import { RLBadge } from "@rimelight/ui/components/badge/RLBadge.tsx";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLCheckbox } from "@rimelight/ui/components/checkbox/RLCheckbox.tsx";
import { RLHeader } from "@rimelight/ui/components/header/RLHeader.tsx";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import { RLLabel } from "@rimelight/ui/components/label/RLLabel.tsx";
import { RLModal } from "@rimelight/ui/components/modal/RLModal.tsx";
import { RLSelect } from "@rimelight/ui/components/select/RLSelect.tsx";
import { RLSidebar } from "@rimelight/ui/components/sidebar/RLSidebar.tsx";
import { RLSlider } from "@rimelight/ui/components/slider/RLSlider.tsx";
import { Foundation } from "./foundations.tsx";
import {
  COVERAGE_ID,
  DEFAULT_ENTRY_ID,
  ENTRIES,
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

function omitKey(values: PropValues, name: string): PropValues {
  const next = { ...values };
  delete next[name];
  return next;
}

export default function App(props: AppProps) {
  const [state, setState] = createSignal<GalleryState>(props.initial);
  // Prop overrides from the panel. They are not part of the URL and reset when the story or variant changes.
  const [overrides, setOverrides] = createSignal<PropValues>({});
  // The sidebar's component filter: matches the title text.
  const [navQuery, setNavQuery] = createSignal("");
  const navItems = (section: string) => {
    const q = navQuery().trim().toLowerCase();
    return ENTRIES.filter((item) => item.section === section).filter(
      (item) => q === "" || item.title.toLowerCase().includes(q),
    );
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

  const [aboutOpen, setAboutOpen] = createSignal(false);

  return (
    <div class="gallery">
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
              class="gallery-scale"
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
            <RLButton size="sm" variant="outline" onClick={() => setAboutOpen(true)}>
              About
            </RLButton>
          </div>
        }
      />

      <RLModal
        title="Rimelight"
        description="Version 0.1.0"
        size="sm"
        open={aboutOpen()}
        onUpdateOpen={setAboutOpen}
      />

      <div class="gallery-body">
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
                </Show>
                <For
                  each={navItems(section.id)}
                  fallback={<RLLabel size="xs">Nothing here yet.</RLLabel>}
                >
                  {(item) => (
                    <RLButton
                      class="gallery-nav-item"
                      variant="ghost"
                      size="sm"
                      block
                      justify="start"
                      active={item.id === entry().id}
                      activeVariant="solid"
                      onClick={() => selectEntry(item.id)}
                    >
                      {item.title}
                    </RLButton>
                  )}
                </For>
              </div>
            )}
          </For>
        </RLSidebar>

        <main class="gallery-main">
          <Show when={entry().id !== COVERAGE_ID} fallback={<Coverage onOpen={selectEntry} />}>
            <Show
              when={entry().section === "foundations" || entry().section === "overview"}
              fallback={
                <div class="gallery-workspace">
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
                      <Show when={entry().component}>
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
