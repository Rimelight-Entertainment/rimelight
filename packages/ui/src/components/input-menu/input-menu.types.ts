import type { InferThemeProps } from "../../resolver";
import type { RLInputMenuTheme } from "../../themes.generated";

export type RLInputMenuProps = InferThemeProps<typeof RLInputMenuTheme> &
  Pick<
    InputMenuProps,
    | "invalid"
    | "filterPlaceholder"
    | "noResultsText"
    | "maxVisible"
    | "bottomLimit"
    | "ariaLabel"
    | "onUpdateOpen"
  > & {
    /**
     * Selectable options. A string is used as both label and value.
     * @default []
     */
    items?: (string | InputMenuItem)[];
    /**
     * Controlled value. Omit to let the component manage its own value.
     * @default undefined
     */
    value?: string | undefined;
    /**
     * Called with the selected item's value.
     * @default undefined
     */
    onUpdateValue?: (value: string) => void;
    /**
     * Text shown in the trigger when no item is selected.
     * @default undefined (falls back to the localized "Select item...")
     */
    placeholder?: string;
    /**
     * Disabled state.
     * @default false
     */
    disabled?: boolean;
    /**
     * Form field name for the hidden input that holds the value.
     * @default undefined
     */
    name?: string;
    /**
     * Visible label rendered above the trigger.
     * @default undefined
     */
    label?: string;
    /**
     * Accessible label applied to the trigger button.
     * @default undefined
     */
    "aria-label"?: string | undefined;
    /**
     * Element ID that labels the trigger button.
     * @default undefined
     */
    "aria-labelledby"?: string | undefined;
    /**
     * Element ID that describes the trigger button.
     * @default undefined
     */
    "aria-describedby"?: string | undefined;
  };

// BEGIN GENERATED from spec/components/InputMenu.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `InputMenu`, generated from spec/components/InputMenu.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputMenuProps {
  /**
   * Selected value, or the joined selection when `multiple`. Controlled with `onUpdateValue`. Owner decision: array value for multiple.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Text typed in the filter. Controlled with `onUpdateQuery`.
   * @default ""
   */
  query?: string | undefined;
  /**
   * Choices, in order.
   * @default []
   */
  items?: (string | InputMenuItem)[] | undefined;
  /**
   * Allows several selections. `value` then holds every selected value (folds Multiselect).
   * @default false
   */
  multiple?: boolean | undefined;
  /**
   * Visible label above the field.
   * @default ""
   */
  label?: string | undefined;
  /**
   * Shown when nothing is selected.
   * @default ""
   */
  placeholder?: string | undefined;
  /**
   * Form field name.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Blocks interaction.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Control size token.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Shows the error styling.
   * @default false
   */
  invalid?: boolean | undefined;
  /**
   * Hint shown in the filter field at the top of the menu.
   * @default "Search"
   */
  filterPlaceholder?: string | undefined;
  /**
   * Shown in the menu when the filter matches nothing. Empty uses the shared locale string.
   * @default ""
   */
  noResultsText?: string | undefined;
  /**
   * Largest number of result rows the menu shows before it scrolls.
   * @default 8
   */
  maxVisible?: number | undefined;
  /**
   * Window y the menu must stay above. The menu opens upward when there is no room below. 0 disables the flip.
   * @default 0
   */
  bottomLimit?: number | undefined;
  /**
   * Content rendered after the menu and its hidden input.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the selection changes.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Fires as the filter text changes.
   */
  onUpdateQuery?: ((query: string) => void) | undefined;
  /**
   * Fires when the menu opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}

export interface InputMenuItem {
  /**
   * Text shown in the list and in the trigger.
   */
  label: string;
  /**
   * Value reported through the value event when the item is selected.
   */
  value: string;
  /**
   * Disables this item.
   */
  disabled?: boolean | undefined;
  /**
   * Icon shown before the label, in the list and in the trigger.
   */
  icon?: string | undefined;
  /**
   * Initials drawn in a square where the icon would be. Empty means none.
   */
  badge?: string | undefined;
  /**
   * Group heading shown above the first item of each run with the same group.
   */
  group?: string | undefined;
  /**
   * Picture shown before the label, round-cropped. Takes precedence over `icon` and `badge`. Empty means none.
   */
  avatar?: string | undefined;
}
// END GENERATED from spec/components/InputMenu.json

/** One line of the menu list: a group heading or a selectable item. */
export type InputMenuRow = { kind: "group"; label: string } | { kind: "item"; item: InputMenuItem };
