import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLListboxTheme } from "../../themes.generated";

/**
 * Listbox container.
 * @status stub
 */
/** Context of the `itemsSlot`: the rows, the selection, and the picks the caller's rows call. */
export interface ListboxItemsContext {
  /** Rows, in order. */
  items: ListItem[];
  /** Selected values. */
  value: string[];
  /** Whether several rows can be selected. */
  multiple: boolean;
  /** Picks the row with this value, as a click on a built-in row does. */
  select: (value: string) => void;
  /** Activates the row with this value, as Enter or a double click does. */
  activate: (value: string) => void;
}

/**
 * Listbox container.
 * @status stub
 */
export type RLListboxProps = InferThemeProps<typeof RLListboxTheme> &
  Omit<ListboxProps, "itemsSlot"> & {
    /**
     * Draws the rows in place of the built-in rows. Context: items, value, multiple, select and activate.
     */
    itemsSlot?: SlotRenderer<ListboxItemsContext>;
  };

// BEGIN GENERATED from spec/components/Listbox.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Listbox`, generated from spec/components/Listbox.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface ListboxProps {
  /**
   * Rows, in order.
   * @default []
   */
  items?: ListItem[] | undefined;
  /**
   * Selected values. Controlled: bind with `onUpdateValue`.
   * @default []
   */
  value?: string[] | undefined;
  /**
   * Allows several selected rows. Slint: shift and ctrl clicks.
   * @default false
   */
  multiple?: boolean | undefined;
  /**
   * Accessible name of the list.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Index of the row with the keyboard focus, -1 when the list has no rows. Read-only.
   * @default -1
   */
  focusRow?: number | undefined;
  /**
   * Draws the rows in place of the built-in rows (icon, label and description). Context: items and value (the selected values), multiple, and the functions select(value) and activate(value); Slint: pick(index, shift, ctrl) and activate-row(index), the same functions the built-in rows call. Rows the caller draws take the keyboard and pointer picks through those functions.
   */
  itemsSlot?: (ctx: {
    items: ListItem[];
    value: string[];
    multiple: boolean;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Selection changed.
   */
  onUpdateValue?: ((value: string[]) => void) | undefined;
  /**
   * Enter or double click on a row.
   */
  onActivate?: ((value: string) => void) | undefined;
}

export interface ListItem {
  /**
   * Identifier.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Row text.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Icon before the label.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Second line.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Not selectable.
   * @default false
   */
  disabled?: boolean | undefined;
}
// END GENERATED from spec/components/Listbox.json
