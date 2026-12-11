import { For, Show, createSignal, onSettled } from "solid-js";
import { isServer } from "@solidjs/web";
import { VIEWPORT_WIDTH, queryFor, type Entry, type GalleryState, type VariantSpec } from "./model.ts";
import { Stage } from "./story.tsx";

/**
 * The Slint side is a prebuilt wasm bundle written into the gallery's static folder (README 5.3, 5.6).
 * Its file names are a guess until the wasm build exists; the view only checks that they are served.
 */
const SLINT_DIR = "/slint";
const SLINT_FILES = [`${SLINT_DIR}/rimelight_gallery.js`, `${SLINT_DIR}/rimelight_gallery_bg.wasm`];

type SlintStatus = "checking" | "present" | "absent";
type ParityView = "split" | "overlay" | "report";

const VIEWS: { id: ParityView; label: string }[] = [
  { id: "split", label: "Split" },
  { id: "overlay", label: "Overlay" },
  { id: "report", label: "Report" },
];

async function isServed(url: string): Promise<boolean> {
  const response = await fetch(url, { method: "HEAD" });
  // The dev server answers unknown paths with the HTML shell, so the type must be the module or wasm type.
  const type = response.headers.get("content-type") ?? "";
  return response.ok && !type.includes("text/html");
}

export interface ParityProps {
  entry: () => Entry;
  variant: () => VariantSpec;
  state: () => GalleryState;
}

export function Parity(props: ParityProps) {
  const [view, setView] = createSignal<ParityView>("split");
  const [slint, setSlint] = createSignal<SlintStatus>("checking");
  const [opacity, setOpacity] = createSignal(50);

  onSettled(() => {
    if (isServer) return;
    Promise.all(SLINT_FILES.map(isServed)).then(
      (served) => setSlint(served.every(Boolean) ? "present" : "absent"),
      () => setSlint("absent"),
    );
  });

  // The Solid side always renders with chrome off, as the Slint side does.
  const solidOptions = () => ({ ...props.state(), chrome: false });
  const slintSrc = () => `${SLINT_DIR}/index.html${queryFor({ ...props.state(), chrome: false })}`;

  const SlintSlot = () => (
    <Show
      when={slint() === "present"}
      fallback={
        <div class="gallery-slint-missing">
          {slint() === "checking" ? "Checking for the wasm bundle" : "wasm bundle not built"}
        </div>
      }
    >
      <iframe class="gallery-slint-frame" src={slintSrc()} title="Slint gallery" />
    </Show>
  );

  return (
    <section class="gallery-parity">
      <header class="gallery-parity-head">
        <a class="gallery-link" href={`/${queryFor(props.state())}`}>
          Back to stories
        </a>
        <h1 class="gallery-foundation-title">{props.entry().title}</h1>
        <code class="gallery-muted">
          {props.entry().id} / {props.variant().id}
        </code>
        <nav class="gallery-tabs" aria-label="Parity views">
          <For each={VIEWS}>
            {(item) => (
              <button
                type="button"
                class="gallery-tab"
                aria-selected={view() === item.id}
                onClick={() => setView(item.id)}
              >
                {item.label}
              </button>
            )}
          </For>
        </nav>
      </header>

      <Show when={view() === "split"}>
        <div class="gallery-split" style={{ width: VIEWPORT_WIDTH[props.state().viewport] }}>
          <div class="gallery-split-pane">
            <Stage
              story={() => props.entry()}
              variant={() => props.variant()}
              options={solidOptions}
              overrides={() => ({})}
            />
          </div>
          <div class="gallery-split-pane">
            <SlintSlot />
          </div>
        </div>
      </Show>

      <Show when={view() === "overlay"}>
        <div class="gallery-overlay" style={{ width: VIEWPORT_WIDTH[props.state().viewport] }}>
          <div class="gallery-overlay-solid">
            <Stage
              story={() => props.entry()}
              variant={() => props.variant()}
              options={solidOptions}
              overrides={() => ({})}
            />
          </div>
          <div class="gallery-overlay-slint" style={{ opacity: opacity() / 100, "mix-blend-mode": "difference" }}>
            <SlintSlot />
          </div>
          <label class="gallery-overlay-control">
            Slint opacity
            <input
              type="range"
              min="0"
              max="100"
              value={opacity()}
              onInput={(event: Event) => setOpacity(Number((event.currentTarget as HTMLInputElement).value))}
            />
          </label>
        </div>
      </Show>

      <Show when={view() === "report"}>
        <div class="gallery-report">
          <p>No parity report yet. The capture and compare pipeline (README 5.5) is not implemented.</p>
        </div>
      </Show>
    </section>
  );
}
