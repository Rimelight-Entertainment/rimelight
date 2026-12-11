import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLCollapsibleTheme } from "../../themes.generated";

export interface CollapsibleSlotContext {
  open: boolean;
}

export type RLCollapsibleProps = InferThemeProps<typeof RLCollapsibleTheme> & {
  /**
   * When `true`, prevents the user from interacting with the collapsible.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * The controlled open state. Pair with `onUpdateOpen`.
   */
  open?: boolean | undefined;
  /**
   * Called with the next open state when the user toggles the collapsible.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
  /**
   * When `true`, the content is unmounted while closed. When `false`, it stays mounted and is hidden.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Trigger element. Receives `{ open }`. When set, `children` renders as the content.
   */
  triggerSlot?: SlotRenderer<CollapsibleSlotContext>;
  /**
   * Body element. Receives `{ open }`. When set, `children` renders as the trigger unless `triggerSlot` is set.
   */
  bodySlot?: SlotRenderer<CollapsibleSlotContext>;
};

// BEGIN GENERATED from spec/components/Collapsible.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Collapsible`, generated from spec/components/Collapsible.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CollapsibleProps {
  /**
   * Controlled open state. Bind with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Prevents toggling.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Removes the content from the DOM while closed.
   * Web only: DOM detail.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Element that toggles the content. Typed: receives `open`.
   */
  triggerSlot?: ((ctx: { open: boolean }) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Content shown while open.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/Collapsible.json
