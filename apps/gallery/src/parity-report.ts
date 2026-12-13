// The parity data shapes (README 5.5). scripts/parity/capture.ts writes WebCapture files, compare.ts writes
// ParityReport to parity-out/report.json, and the Report tab in parity.tsx reads it. Paths are relative to parity-out/.

export type ParityStatus = "pass" | "fail" | "missing-native" | "web-only";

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
  /** False when any check below fails. Serious and critical axe violations count; lesser ones are listed only. */
  ok: boolean;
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

export interface GeometryFailure {
  part: string;
  reason: string;
  dx?: number;
  dy?: number;
  dw?: number;
  dh?: number;
}

export interface ColourFailure {
  part: string;
  point: string;
  deltaE: number;
}

export interface ParityCase {
  variant: string;
  theme: string;
  viewport: string;
  status: ParityStatus;
  geometry: { ok: boolean | null; parts: number; failures: GeometryFailure[] };
  colour: { ok: boolean | null; maxDeltaE: number | null; failures: ColourFailure[] };
  image: {
    /** Share of differing pixels (anti-aliasing ignored), or null when no native capture exists. */
    score: number | null;
    threshold: number | null;
    ok: boolean | null;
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
  /** The story's image threshold from parity-thresholds.json (ratchets down only). */
  threshold: number | null;
  cases: ParityCase[];
}

export interface ParityReport {
  schema: 1;
  generatedAt: string;
  mode: "report";
  summary: {
    stories: number;
    cases: number;
    /** Cases with a serious or critical axe violation: reported, not counted in pass or fail. */
    contrast: number;
    pass: number;
    fail: number;
    missingNative: number;
    webOnly: number;
  };
  rows: ParityRow[];
}
