import { For, Show, createMemo, createSignal } from "solid-js";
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
import { Parity } from "./parity.tsx";
import { PropsPanel } from "./props-panel.tsx";
import { ApiDocs, Coverage, Stage } from "./story.tsx";

export interface AppProps {
  /** The request path. `/parity` is the parity view; anything else is the stories frame. */
  path: string;
  /** Read from the URL on the server and in the browser, so both render the same first frame. */
  initial: GalleryState;
}

const FALLBACK_ENTRY = findEntry(DEFAULT_ENTRY_ID) ?? ENTRIES[0];

const specOf = (item: Entry) => (item.component ? SPECS.get(item.component) : undefined);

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
    return ENTRIES.filter((item) => item.section === section)
      .filter((item) => {
        if (section !== "components") return true;
        const spec = item.component ? SPECS.get(item.component) : undefined;
        if (
          navTodoOnly() &&
          spec &&
          spec.platforms.web === "done" &&
          spec.platforms.slint === "done"
        )
          return false;
        return q === "" || item.title.toLowerCase().includes(q);
      })
      .sort((x, y) => (section === "components" ? x.title.localeCompare(y.title) : 0));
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

  const isParity = () => props.path === "/parity";
  const foundationSlug = () => entry().id.slice("foundations/".length);

  return (
    <div class="gallery" data-chrome={state().chrome ? "on" : "off"}>
      <header class="gallery-toolbar" aria-label="Gallery toolbar">
        <strong class="gallery-brand">Rimelight gallery</strong>
        <label class="gallery-field">
          Theme
          <select
            class="gallery-select"
            value={state().theme}
            onChange={(event: Event) =>
              update({ theme: (event.currentTarget as HTMLSelectElement).value as Theme })
            }
          >
            <For each={[...THEMES]}>{(theme) => <option value={theme}>{theme}</option>}</For>
          </select>
        </label>
        <label class="gallery-field">
          Locale
          <select
            class="gallery-select"
            value={state().locale}
            onChange={(event: Event) =>
              update({ locale: (event.currentTarget as HTMLSelectElement).value as Locale })
            }
          >
            <For each={[...LOCALES]}>{(locale) => <option value={locale}>{locale}</option>}</For>
          </select>
        </label>
        <label class="gallery-field">
          Viewport
          <select
            class="gallery-select"
            value={state().viewport}
            onChange={(event: Event) =>
              update({ viewport: (event.currentTarget as HTMLSelectElement).value as Viewport })
            }
          >
            <For each={[...VIEWPORTS]}>
              {(viewport) => <option value={viewport}>{viewport}</option>}
            </For>
          </select>
        </label>
        <label class="gallery-field">
          Text scale
          <input
            type="range"
            min="100"
            max="200"
            step="5"
            value={state().scale}
            onInput={(event: Event) =>
              update({ scale: Number((event.currentTarget as HTMLInputElement).value) })
            }
          />
          <span class="gallery-muted">{state().scale}%</span>
        </label>
        <label class="gallery-field">
          <input
            type="checkbox"
            checked={state().motion === "reduced"}
            onChange={(event: Event) =>
              update({
                motion: (event.currentTarget as HTMLInputElement).checked ? "reduced" : "full",
              })
            }
          />
          Reduced motion
        </label>
        <label class="gallery-field">
          <input
            type="checkbox"
            checked={state().chrome}
            onChange={(event: Event) =>
              update({ chrome: (event.currentTarget as HTMLInputElement).checked })
            }
          />
          Chrome
        </label>
        <a class="gallery-link" href={`${props.path}${queryFor(state())}&ssr=off`}>
          Client only
        </a>
        <a class="gallery-link" href={`/parity${queryFor(state())}&ssr=off`}>
          Parity
        </a>
      </header>

      <Show when={!isParity()} fallback={<Parity entry={entry} variant={variant} state={state} />}>
        <div class="gallery-body">
          <Show when={state().chrome}>
            <nav class="gallery-sidebar" data-sidebar aria-label="Stories">
              <For each={SECTIONS}>
                {(section) => (
                  <section class="gallery-section">
                    <h2 class="gallery-section-title">{section.title}</h2>
                    <Show when={section.id === "components"}>
                      <input
                        class="gallery-nav-filter"
                        type="search"
                        placeholder="Filter components"
                        value={navQuery()}
                        onInput={(event: Event) =>
                          setNavQuery((event.currentTarget as HTMLInputElement).value)
                        }
                      />
                      <label class="gallery-nav-check">
                        <input
                          type="checkbox"
                          checked={navTodoOnly()}
                          onChange={(event: Event) =>
                            setNavTodoOnly((event.currentTarget as HTMLInputElement).checked)
                          }
                        />
                        Not done yet
                      </label>
                    </Show>
                    <For
                      each={navItems(section.id)}
                      fallback={<p class="gallery-muted">Nothing here yet.</p>}
                    >
                      {(item) => (
                        <button
                          type="button"
                          class="gallery-nav-item"
                          aria-current={item.id === entry().id ? "page" : undefined}
                          onClick={() => selectEntry(item.id)}
                        >
                          {item.title}
                          <Show when={specOf(item)}>
                            {(spec) => (
                              <span class="gallery-nav-dots" aria-hidden="true">
                                <i data-status={spec().platforms.web} />
                                <i data-status={spec().platforms.slint} />
                              </span>
                            )}
                          </Show>
                        </button>
                      )}
                    </For>
                  </section>
                )}
              </For>
            </nav>
          </Show>

          <main class="gallery-main">
            <Show when={entry().id !== COVERAGE_ID} fallback={<Coverage onOpen={selectEntry} />}>
              <Show
                when={entry().section === "foundations"}
                fallback={
                  <div class="gallery-workspace">
                    <Show when={state().chrome}>
                      <header class="gallery-story-head">
                        <h1 class="gallery-foundation-title">{entry().title}</h1>
                        <code class="gallery-muted">{entry().id}</code>
                        <nav
                          class="gallery-variants"
                          aria-label="Variants"
                          hidden={entry().apiOnly}
                        >
                          <For each={entry().variants}>
                            {(item) => (
                              <button
                                type="button"
                                class="gallery-tab"
                                aria-pressed={item.id === variant().id ? "true" : "false"}
                                onClick={() => selectVariant(item.id)}
                              >
                                {item.title}
                              </button>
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
      </Show>
    </div>
  );
}
