// BEGIN GENERATED from spec/components/StatusDot.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `StatusDot`, generated from spec/components/StatusDot.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface StatusDotProps {
  /**
   * @default "neutral"
   */
  tone?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  accessibleName?: string | undefined;
}
// END GENERATED from spec/components/StatusDot.json
