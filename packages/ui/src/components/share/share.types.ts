import type { InferThemeProps } from "../../resolver";
import type { ButtonWebProps } from "../button/button.types";
import type { RLShareTheme } from "../../themes.generated";

/**
 * Share button props. Wraps `RLButton`; `label`, `leadingIcon`, `onClick` and
 * the active/loading/square props are owned by the component. `@status stable`.
 */
export type RLShareProps = Omit<
  InferThemeProps<typeof RLShareTheme> & ButtonWebProps,
  | "href"
  | "label"
  | "leadingIcon"
  | "trailingIcon"
  | "loading"
  | "loadingAuto"
  | "square"
  | "active"
  | "activeColor"
  | "activeVariant"
  | "onClick"
>;

// BEGIN GENERATED from spec/components/Share.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Share`, generated from spec/components/Share.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ShareProps {}
// END GENERATED from spec/components/Share.json
