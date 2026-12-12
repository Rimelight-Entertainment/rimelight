import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLErrorProps } from "../error/error.types";
import type { RLErrorBoundaryTheme } from "../../themes.generated";

/**
 * Error boundary props. Renders a themed `div` root (`as` changes the tag) around the children.
 * When a child throws, `RLError` (or a custom `fallbackSlot`) renders in place of the children.
 * `theme` is forwarded to the default `RLError`. `@status stable`.
 */
export type RLErrorBoundaryProps = Omit<
  InferThemeProps<typeof RLErrorBoundaryTheme>,
  "children" | "onError"
> & {
  /**
   * Content to protect. Any error thrown while rendering it (including rejected
   * async reads) is caught here.
   */
  children: JSX.Element;

  /**
   * Fully custom fallback. Receives `{ error, reset }`, where `reset` re-runs the children.
   * When omitted, `RLError` is rendered.
   * @default undefined
   */
  fallbackSlot?: SlotRenderer<{ error: unknown; reset: () => void }>;

  /**
   * When this value changes while an error is shown, the boundary resets.
   * Pass the route pathname so navigating away clears the error.
   * @default undefined
   */
  resetKey?: unknown;

  /**
   * Props forwarded to the default `RLError` (`fullscreen`, `color`, …).
   * @default undefined
   */
  errorProps?: Omit<RLErrorProps, "error">;

  /**
   * Called once per caught error, e.g. to report it. When no handler is set, the web
   * component logs the error to the console.
   */
  onError?: (message: string, error: unknown) => void;

  /**
   * Label of the retry button shown for 5xx errors.
   * @default translated "Try again"
   */
  retryLabel?: string;

  /**
   * Label of the home button.
   * @default translated "Go home"
   */
  homeLabel?: string;

  /**
   * Target of the home button, localized automatically.
   * @default "/"
   */
  homeHref?: string;
};

// BEGIN GENERATED from spec/components/ErrorBoundary.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `ErrorBoundary`, generated from spec/components/ErrorBoundary.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ErrorBoundaryProps {
  /**
   * When this value changes while an error is shown, the boundary resets. Pass the route pathname so navigating away clears the error.
   * @default null
   */
  resetKey?: string | undefined;
  /**
   * Props forwarded to the default `RLError` (`fullscreen`, `color`, …).
   * @default null
   */
  errorProps?: string | undefined;
  /**
   * Label of the retry button shown for 5xx errors.
   * @default null
   */
  retryLabel?: string | undefined;
  /**
   * Label of the home button.
   * @default null
   */
  homeLabel?: string | undefined;
  /**
   * Target of the home button, localized automatically.
   * @default "/"
   */
  homeHref?: string | undefined;
  /**
   * Content to protect. Any error thrown while rendering it (including rejected async reads) is caught here.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fully custom fallback. Receives `{ error, reset }`, where `reset` re-runs the children. When omitted, `RLError` is rendered.
   */
  fallbackSlot?: (ctx: { error: string; reset: () => void }) => import("@solidjs/web").JSX.Element;
  /**
   * Called once per caught error, e.g. to report it. When no handler is set, the web component logs the error to the console.
   */
  onError?: ((message: string) => void) | undefined;
}
// END GENERATED from spec/components/ErrorBoundary.json
