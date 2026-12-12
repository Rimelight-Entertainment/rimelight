import type { InferThemeProps } from "../../resolver";
import type { RLListboxTheme } from "../../themes.generated";

/**
 * Listbox container.
 * @status stub
 */
export type RLListboxProps = InferThemeProps<typeof RLListboxTheme> & {
  /**
   * Rows, in order.
   */
  items?: ListItem[] | undefined;
  /**
   * Selected values.
   */
  value?: string[] | undefined;
  /**
   * Renders one row. Receives the row, its index and whether it is selected.
   */
  itemSlot?: (ctx: {
    item: ListItem;
    index: number;
    selected: boolean;
  }) => import("@solidjs/web").JSX.Element;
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
   * Renders one row. Context: the row, its index and whether it is selected.
   */
  itemSlot?: ((item: ListItem) => import("@solidjs/web").JSX.Element) | undefined;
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
