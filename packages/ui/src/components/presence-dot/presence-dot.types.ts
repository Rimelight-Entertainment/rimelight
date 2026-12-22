// BEGIN GENERATED from spec/components/PresenceDot.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PresenceDot`, generated from spec/components/PresenceDot.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
/**
 */
export type Presence = "none" | "online" | "away" | "busy" | "offline";

export interface PresenceDotProps {
  /**
   * @default "online"
   */
  presence?: Presence | undefined;
  /**
   * @default ""
   */
  accessibleName?: string | undefined;
  /**
   * Content placed by the caller inside the presence dot.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PresenceDot.json
