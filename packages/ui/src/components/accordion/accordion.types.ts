import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLAccordionTheme } from "../../themes.generated";

export type AccordionValue = string | string[] | undefined;

export type RLAccordionProps = InferThemeProps<typeof RLAccordionTheme> & {
  /**
   * An array of accordion items to render.
   */
  items?: AccordionItem[] | undefined;
  /**
   * The summary text displayed when the accordion is collapsed (single-item usage, no `items`).
   */
  summary?: string | undefined;
  /**
   * Whether one or several items can be open at a time.
   * @default "single"
   */
  type?: "single" | "multiple" | undefined;
  /**
   * When `type` is `"single"`, allows closing the open item by clicking its trigger.
   * Ignored when `type` is `"multiple"`.
   * @default true
   */
  collapsible?: boolean | undefined;
  /**
   * Controlled open value(s). A string for `type="single"`, an array for `type="multiple"`.
   * Pair with `onUpdateValue`.
   */
  value?: string | string[] | undefined;
  /**
   * Called with the next open value(s) whenever the user changes them.
   */
  onUpdateValue?: ((value: AccordionValue) => void) | undefined;
  /**
   * Icon name displayed on the right side of each trigger, resolved via RLIcon.
   * @default "chevron-down"
   */
  trailingIcon?: string | undefined;
  /**
   * Prevents the user from interacting with the accordion and all its items.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * When `true`, collapsed content is unmounted from the DOM. When `false`, content stays mounted
   * and is hidden natively by the closed `<details>`.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Explicit native group name for the `<details>` items. When omitted no `name` renders, so
   * independent accordions never merge into one native group.
   */
  name?: string | undefined;
  /**
   * Custom leading content per item. Falls back to `item.icon`.
   */
  leadingSlot?: SlotRenderer<{ item: AccordionItem; index: number }>;
  /**
   * Custom trailing content per item. Falls back to the `trailingIcon` prop or `item.trailingIcon`.
   */
  trailingSlot?: SlotRenderer<{ item: AccordionItem; index: number }>;
  /**
   * Custom body content per item. Falls back to `item.content`.
   */
  bodySlot?: SlotRenderer<{ item: AccordionItem; index: number }>;
};

// BEGIN GENERATED from spec/components/Accordion.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Accordion`, generated from spec/components/Accordion.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface AccordionProps {
  /**
   * Sections, in order.
   * @default []
   */
  items?: AccordionItem[] | undefined;
  /**
   * Whether one or several items may be open.
   * @default "single"
   */
  type?: "single" | "multiple" | undefined;
  /**
   * In single mode, the open item can be closed by its trigger.
   * @default true
   */
  collapsible?: boolean | undefined;
  /**
   * Open item values. Controlled: bind with `onUpdateValue`. Single mode uses the first value (review O-9: web string form removed).
   * @default []
   */
  value?: string[] | undefined;
  /**
   * Icon on the right of each trigger. Overridden per item.
   * @default "chevron-down"
   */
  trailingIcon?: string | undefined;
  /**
   * Disables the whole accordion.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Removes closed content from the DOM.
   * Web only: DOM detail; Slint builds only open content.
   * @default true
   */
  unmountOnHide?: boolean | undefined;
  /**
   * Native group name for the details elements.
   * Web only: DOM detail; native has no details element.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Content before each label. Context: the item and its index.
   */
  leadingSlot?: (ctx: { item: AccordionItem; index: number }) => import("@solidjs/web").JSX.Element;
  /**
   * Content after each label. Context: the item and its index.
   */
  trailingSlot?: (ctx: {
    item: AccordionItem;
    index: number;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Content of an open item. Context: the item and its index. Default: item.content.
   */
  bodySlot?: (ctx: { item: AccordionItem; index: number }) => import("@solidjs/web").JSX.Element;
  /**
   * The user changed the open items.
   */
  onUpdateValue?: ((value: string[]) => void) | undefined;
}

export interface AccordionItem {
  /**
   * Identifier. Empty falls back to the index. Used for controlled state (`value`).
   */
  value?: string | undefined;
  /**
   * Visible label of the trigger.
   */
  label?: string | undefined;
  /**
   * Icon name rendered before the label.
   */
  icon?: string | undefined;
  /**
   * Icon name rendered after the label. Overrides the list trailingIcon for this item.
   */
  trailingIcon?: string | undefined;
  /**
   * Body content rendered when the item is open.
   */
  content?: string | undefined;
  /**
   * Disables this item.
   */
  disabled?: boolean | undefined;
  /**
   * Per-item slot class overrides, merged over the component ui.
   */
  ui?: import("../../types").ThemeUI | undefined;
  /**
   * Additional classes for this item's root slot.
   */
  class?: import("../../types").ClassValue | undefined;
}
// END GENERATED from spec/components/Accordion.json
