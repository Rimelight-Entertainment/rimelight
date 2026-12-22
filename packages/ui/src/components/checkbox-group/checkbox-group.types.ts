import type { SlotRenderer, ThemeColor } from "../../types";
import type { CheckboxSide, CheckboxSize } from "../checkbox/checkbox.types";
import type { InferThemeProps } from "../../resolver";
import type { RLCheckboxGroupTheme } from "../../themes.generated";

export type CheckboxGroupItemValue = string | number;

export interface CheckboxGroupItemObject {
  label?: string | undefined;
  description?: string | undefined;
  disabled?: boolean | undefined;
  value?: CheckboxGroupItemValue | undefined;
  id?: string | undefined;
  icon?: string | undefined;
  class?: string | undefined;
}

export type CheckboxGroupItem = CheckboxGroupItemValue | CheckboxGroupItemObject;

export type CheckboxGroupOrientation = "horizontal" | "vertical";
export type CheckboxGroupLayout = "list" | "card" | "table";

/** Context of the `itemsSlot`: the normalized items, the checked values, the limit, and the toggle the rows call. */
export interface CheckboxGroupItemsContext {
  /** Items, normalized, in order. */
  items: CheckboxGroupItemObject[];
  /** Checked values. */
  value: CheckboxGroupItemValue[];
  /** Maximum number of checked values; 0 means no limit. */
  max: number;
  /** True when the unchecked items are disabled. */
  maxReached: boolean;
  /** Reports a toggle of the item with this value to `checked`, as a click on a built-in row does. */
  toggle: (value: CheckboxGroupItemValue, checked: boolean) => void;
}

export type RLCheckboxGroupProps<T extends CheckboxGroupItem = CheckboxGroupItem> = Omit<
  InferThemeProps<typeof RLCheckboxGroupTheme>,
  "onChange" | "highlight" | "disabled"
> & {
  /**
   * Group legend or title.
   */
  legend?: string | undefined;

  /**
   * When `items` is an array of objects, the field used as the value.
   * @default 'value'
   */
  valueKey?: string | undefined;

  /**
   * When `items` is an array of objects, the field used as the label.
   * @default 'label'
   */
  labelKey?: string | undefined;

  /**
   * When `items` is an array of objects, the field used as the description.
   * @default 'description'
   */
  descriptionKey?: string | undefined;

  /**
   * Items rendered as checkboxes.
   */
  items?: T[] | undefined;

  /**
   * The controlled array of selected values.
   */
  value?: CheckboxGroupItemValue[] | undefined;

  /**
   * Size scale for all checkboxes in the group.
   * @default 'md'
   */
  size?: CheckboxSize | undefined;

  /**
   * Layout preset of the group. `table` renders items as a joined bordered table; `card` renders each item as a tile.
   * @default 'list'
   */
  layout?: CheckboxGroupLayout | undefined;

  /**
   * Layout orientation of the items.
   * @default 'vertical'
   */
  orientation?: CheckboxGroupOrientation | undefined;

  /**
   * Color theme variant for child checkboxes.
   * @default 'primary'
   */
  color?: ThemeColor | undefined;

  /**
   * Highlight the ring color like a focus state on every child checkbox.
   * @default false
   */
  highlight?: boolean | undefined;

  /**
   * Edge the checkbox box sits on relative to each label.
   * @default 'start'
   */
  side?: CheckboxSide | undefined;

  /**
   * Whether each checkbox box is rendered. When `false`, the icon is rendered above each label instead.
   * @default true
   */
  hasIndicator?: boolean | undefined;

  /**
   * Icon name (built-in name, `set:name`, or `i-<set>-<name>` class) used by every checkbox in the group.
   * @default 'check'
   */
  icon?: string | undefined;

  /**
   * Whether the entire group is disabled.
   */
  disabled?: boolean | undefined;

  /**
   * The maximum number of values that can be selected.
   */
  max?: number | null | undefined;

  /**
   * Form field name for all inputs in the group.
   */
  name?: string | undefined;

  /**
   * Whether selecting at least one item is required.
   */
  required?: boolean | undefined;

  /**
   * Unique ID for the group.
   */
  id?: string | undefined;

  /**
   * Value change callback.
   */
  onUpdateValue?: ((value: CheckboxGroupItemValue[]) => void) | undefined;

  /**
   * Replaces the legend. Renders instead of the `legend` prop.
   */
  legendSlot?: SlotRenderer;

  /**
   * Replaces each item label. Receives the normalized item.
   */
  labelSlot?: SlotRenderer<{ item: CheckboxGroupItemObject }>;

  /**
   * Replaces each item description. Receives the normalized item.
   */
  descriptionSlot?: SlotRenderer<{ item: CheckboxGroupItemObject }>;

  /**
   * Draws the rows in place of the built-in checkboxes. Context: items, value, max, maxReached and toggle(value, checked).
   */
  itemsSlot?: SlotRenderer<CheckboxGroupItemsContext>;
};

// BEGIN GENERATED from spec/components/CheckboxGroup.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `CheckboxGroup`, generated from spec/components/CheckboxGroup.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CheckboxGroupProps {
  /**
   * Choices. Fields are fixed: value, label, description, icon (no key remapping).
   * @default []
   */
  items?: CheckboxItem[] | undefined;
  /**
   * Values that are checked. Controlled with `onUpdateValue`.
   * @default []
   */
  value?: string[] | undefined;
  /**
   * Group legend.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Row layout.
   * @default "list"
   */
  layout?: "list" | "card" | "table" | undefined;
  /**
   * Direction of the items.
   * @default "vertical"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Palette for checked items.
   * @default "primary"
   */
  color?:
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
   * Box size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Highlights checked rows.
   * @default false
   */
  highlight?: boolean | undefined;
  /**
   * Default icon for items without their own.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Most items that can be checked. 0 means no limit.
   * @default 0
   */
  max?: number | undefined;
  /**
   * At least one item must be checked.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Blocks interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * True once `max` values are selected.
   * @default null
   */
  maxReached?: boolean | undefined;
  /**
   * Draws the rows in place of the built-in checkboxes. Context: items, value (the checked values), max, maxReached (true when the unchecked items are disabled) and the function toggle(value, checked), which reports a toggle as a click on a built-in row does; Slint: toggle-item(value, checked).
   */
  itemsSlot?: (ctx: {
    items: CheckboxItem[];
    value: string[];
    max: number;
    maxReached: boolean;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Fires when the checked values change.
   */
  onUpdateValue?: ((value: string[]) => void) | undefined;
}

export interface CheckboxItem {
  /**
   * @default ""
   */
  value?: string | undefined;
  /**
   * @default ""
   */
  label?: string | undefined;
  /**
   * @default ""
   */
  description?: string | undefined;
  /**
   * @default ""
   */
  icon?: string | undefined;
  /**
   * @default false
   */
  disabled?: boolean | undefined;
}
// END GENERATED from spec/components/CheckboxGroup.json
