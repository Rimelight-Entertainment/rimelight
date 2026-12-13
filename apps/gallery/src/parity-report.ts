// The parity data shapes (README 5.5). scripts/parity/capture.ts writes WebCapture files, compare.ts writes
// ParityReport to parity-out/report.json, and the Report tab in parity.tsx reads it. Paths are relative to parity-out/.
// The report is raw numbers only: nothing in it passes or fails a case.

/**
 * Whether a case has a native capture to compare with: `both`, `missing-native` (the native capture was not written), or
 * `web-only` (the component is excluded on Slint, so it has no native story).
 */
export type ParityStatus = "both" | "missing-native" | "web-only";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Web only: the part is not painted (`visibility: hidden` or `opacity: 0`, itself or an ancestor), so it is not compared. */
  hidden?: true;
}

export interface WebIssue {
  kind: "hydration" | "console-error" | "exception" | "http" | "capture";
  message: string;
}

export interface AxeViolation {
  id: string;
  impact: string | null;
  help: string;
  nodes: number;
  details?: { html: string; message: string }[];
}

export interface StepCheck {
  do: string;
  path: number[];
  found: boolean;
}

export interface WebChecks {
  hydrated: boolean;
  issues: WebIssue[];
  serverDiff: { compared: boolean; same: boolean | null; detail: string | null };
  steps: StepCheck[];
  axe: AxeViolation[];
  captureError: string | null;
}

/** parity-out/web/<story>/<variant>.<theme>.<viewport>.json (the parts are also the geometry input). */
export interface WebCapture {
  schema: 1;
  story: string;
  variant: string;
  theme: string;
  viewport: string;
  url: string;
  size: { width: number; height: number } | null;
  /** The story card's top left corner in the screenshot: the part boxes are relative to it. */
  origin: { x: number; y: number } | null;
  parts: Record<string, Box>;
  checks: WebChecks;
}

/** parity-out/slint/<story>/<variant>.<theme>.<viewport>.json, written by the native capture. */
export interface NativeCapture {
  /** The story card's top left corner in the screenshot: the part boxes are relative to it. */
  origin: { x: number; y: number };
  parts: Record<string, Box>;
}

/**
 * One part's box difference (native minus web, in CSS px), or the side on which the part is missing. A part missing on
 * one side has no deltas.
 */
export interface GeometryPart {
  part: string;
  missing?: "web" | "native";
  dx?: number;
  dy?: number;
  dw?: number;
  dh?: number;
}

/** The colour difference of one part: the largest ΔE over its sample points, and the point where it occurs. */
export interface ColourPart {
  part: string;
  /** `average` for a text part (the box average), otherwise centre, left, right, top or bottom. */
  point: string;
  deltaE: number;
}

export interface ParityCase {
  variant: string;
  theme: string;
  viewport: string;
  status: ParityStatus;
  /** Empty when there is no native capture to compare with. */
  geometry: { parts: GeometryPart[] };
  /** `maxDeltaE` is null when there is no native capture or no image to compare. */
  colour: { maxDeltaE: number | null; parts: ColourPart[] };
  image: {
    /** Share of differing pixels (anti-aliasing ignored), or null when the case was not compared. */
    score: number | null;
    /** `WIDTHxHEIGHT` of the web and native captures when they differ, otherwise null. */
    sizeMismatch: string | null;
    /** Heatmap PNG, `diff/<story>/<variant>.<theme>.<viewport>.png`. */
    diff: string | null;
    /** `web/<story>/...png` */
    web: string;
    /** `slint/<story>/...png`, or null when the native capture is missing. */
    slint: string | null;
  };
  web: WebChecks;
}

export interface ParityRow {
  story: string;
  title: string;
  status: ParityStatus;
  cases: ParityCase[];
}

export interface ParityReport {
  schema: 1;
  generatedAt: string;
  summary: {
    stories: number;
    cases: number;
    /** Stories (rows) by status. */
    both: number;
    missingNative: number;
    webOnly: number;
    /** Cases with a serious or critical axe violation. */
    contrast: number;
  };
  rows: ParityRow[];
}
