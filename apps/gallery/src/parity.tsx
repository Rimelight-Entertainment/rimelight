import { For, Show, createSignal, onSettled } from "solid-js";
import { isServer } from "@solidjs/web";
import {
  VIEWPORT_WIDTH,
  queryFor,
  type Entry,
  type GalleryState,
  type VariantSpec,
} from "./model.ts";
import type { ParityCase, ParityReport, ParityRow } from "./parity-report.ts";
import { Stage } from "./story.tsx";

/**
 * The Slint side is a prebuilt wasm bundle written into the gallery's static folder (README 5.3, 5.6).
 * Its file names are a guess until the wasm build exists; the view only checks that they are served.
 */
const SLINT_DIR = "/slint";
const SLINT_FILES = [`${SLINT_DIR}/rimelight_gallery.js`, `${SLINT_DIR}/rimelight_gallery_bg.wasm`];

/** Written by `pnpm parity:compare` (README 5.5). In `vp dev` Vite serves it from the project root. */
const REPORT_URL = "/parity-out/report.json";

type SlintStatus = "checking" | "present" | "absent";
type ParityView = "split" | "overlay" | "report";
type ReportState =
  | { status: "idle" }
  | { status: "missing"; reason: string }
  | { status: "ready"; report: ParityReport };

const VIEWS: { id: ParityView; label: string }[] = [
  { id: "split", label: "Split" },
  { id: "overlay", label: "Overlay" },
  { id: "report", label: "Report" },
];

async function loadReport(): Promise<ReportState> {
  const response = await fetch(REPORT_URL, { cache: "no-store" });
  // The dev server answers unknown paths with the HTML shell, so a report must be JSON.
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.includes("json")) {
    return {
      status: "missing",
      reason: `No report at ${REPORT_URL}. Run pnpm parity in apps/gallery first.`,
    };
  }
  return { status: "ready", report: (await response.json()) as ParityReport };
}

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
  const [report, setReport] = createSignal<ReportState>({ status: "idle" });

  // Writes happen in event handlers and promise callbacks only (Solid 2 forbids writes in owned scopes).
  const chooseView = (next: ParityView) => {
    setView(next);
    if (next === "report" && report().status === "idle") {
      loadReport().then(setReport, (error: unknown) =>
        setReport({ status: "missing", reason: `Could not read ${REPORT_URL}: ${String(error)}` }),
      );
    }
  };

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
                aria-selected={view() === item.id ? "true" : "false"}
                onClick={() => chooseView(item.id)}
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
          <div
            class="gallery-overlay-slint"
            style={{ opacity: opacity() / 100, "mix-blend-mode": "difference" }}
          >
            <SlintSlot />
          </div>
          <label class="gallery-overlay-control">
            Slint opacity
            <input
              type="range"
              min="0"
              max="100"
              value={opacity()}
              onInput={(event: Event) =>
                setOpacity(Number((event.currentTarget as HTMLInputElement).value))
              }
            />
          </label>
        </div>
      </Show>

      <Show when={view() === "report"}>
        <ReportView state={report()} />
      </Show>
    </section>
  );
}

const percent = (value: number) => `${(value * 100).toFixed(3)}%`;

function geometrySummary(c: ParityCase): string {
  if (c.status !== "both") return "no native capture";
  if (c.geometry.parts.length === 0) return "no parts compared";
  return c.geometry.parts
    .map((p) =>
      p.missing
        ? `${p.part}: missing in ${p.missing}`
        : `${p.part} dx ${p.dx} dy ${p.dy} dw ${p.dw} dh ${p.dh}`,
    )
    .join("; ");
}

function colourSummary(c: ParityCase): string {
  if (c.colour.maxDeltaE === null) return "n/a";
  const parts = c.colour.parts.map((p) => `${p.part} (${p.point}) ${p.deltaE}`).join(", ");
  return `max ΔE ${c.colour.maxDeltaE}${parts ? `; ${parts}` : ""}`;
}

function imageSummary(c: ParityCase): string {
  const { score, sizeMismatch } = c.image;
  if (score === null) return sizeMismatch ? `not compared, sizes ${sizeMismatch}` : "n/a";
  return `${percent(score)} of pixels differ`;
}

function webSummary(c: ParityCase): string {
  const checks = c.web;
  const missingSteps = checks.steps.filter((step) => !step.found).length;
  const serious = checks.axe.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  ).length;
  return [
    `hydrated ${checks.hydrated ? "yes" : "no"}`,
    `console and exception issues ${checks.issues.length}`,
    `steps not found ${missingSteps}`,
    `axe findings ${checks.axe.length} (${serious} serious or critical)`,
  ].join(", ");
}

function ReportView(props: { state: ReportState }) {
  const loaded = () => (props.state.status === "ready" ? props.state.report : undefined);
  const notice = () => {
    if (props.state.status === "missing") return props.state.reason;
    return props.state.status === "idle"
      ? "Open this tab to load the report."
      : "Loading the report.";
  };
  return (
    <div class="gallery-report">
      <Show when={loaded()} fallback={<p class="gallery-muted">{notice()}</p>}>
        {(report) => (
          <>
            <p>
              Generated {report().generatedAt}. {report().summary.stories} stories (
              {report().summary.cases} cases): {report().summary.both} with both captures,{" "}
              {report().summary.missingNative} missing a native capture, {report().summary.webOnly}{" "}
              web only. {report().summary.contrast} cases with serious or critical axe findings. Raw
              numbers only: nothing here passes or fails.
            </p>
            <table class="gallery-report-table">
              <thead>
                <tr>
                  <th>Story</th>
                  <th>Status</th>
                  <th>Cases</th>
                </tr>
              </thead>
              <tbody>
                <For each={report().rows}>
                  {(row) => (
                    <tr>
                      <td>
                        <a href={`#${row.story}`}>{row.title}</a> <code>{row.story}</code>
                      </td>
                      <td>{row.status}</td>
                      <td>{row.cases.length}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
            <For each={report().rows}>{(row) => <ReportRow row={row} />}</For>
          </>
        )}
      </Show>
    </div>
  );
}

function ReportRow(props: { row: ParityRow }) {
  return (
    <section class="gallery-report-row" id={props.row.story}>
      <h3>
        {props.row.title}{" "}
        <span class={`gallery-status is-${props.row.status}`}>{props.row.status}</span>
      </h3>
      <For each={props.row.cases}>{(c) => <ReportCase c={c} />}</For>
    </section>
  );
}

function ReportCase(props: { c: ParityCase }) {
  return (
    <article class="gallery-report-case">
      <p>
        <strong>{props.c.variant}</strong> {props.c.theme} / {props.c.viewport}{" "}
        <span class={`gallery-status is-${props.c.status}`}>{props.c.status}</span>
      </p>
      <ul>
        <li>Geometry (px): {geometrySummary(props.c)}</li>
        <li>Colour (ΔE): {colourSummary(props.c)}</li>
        <li>Image: {imageSummary(props.c)}</li>
        <li>Web checks: {webSummary(props.c)}</li>
      </ul>
      <div class="gallery-report-images">
        <img src={`/parity-out/${props.c.image.web}`} alt="Web capture" loading="lazy" />
        <Show when={props.c.image.slint}>
          {(src) => <img src={`/parity-out/${src()}`} alt="Native capture" loading="lazy" />}
        </Show>
        <Show when={props.c.image.diff}>
          {(src) => <img src={`/parity-out/${src()}`} alt="Diff heatmap" loading="lazy" />}
        </Show>
      </div>
    </article>
  );
}
