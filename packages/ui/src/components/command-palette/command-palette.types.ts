import type { InferThemeProps } from "../../resolver";
import type { RLCommandPaletteTheme } from "../../themes.generated";

/**
 * Props for `RLCommandPalette`. Renders its children inside the themed root.
 *
 * @status stub
 */
export type RLCommandPaletteProps = InferThemeProps<typeof RLCommandPaletteTheme> & {
  /**
   * Controlled open state, passed to `triggerSlot`.
   */
  open?: boolean | undefined;
  /**
   * Called with the next open state when `triggerSlot` toggles the palette.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
  /**
   * Element that opens the palette. Receives `open` and `toggle()`.
   */
  triggerSlot?: (ctx: { open: boolean; toggle: () => void }) => import("@solidjs/web").JSX.Element;
};

// BEGIN GENERATED from spec/components/CommandPalette.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `CommandPalette`, generated from spec/components/CommandPalette.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CommandPaletteProps {
  /**
   * Controlled open state. Bind with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Search text. Controlled: bind with `onUpdateQuery`.
   * @default ""
   */
  query?: string | undefined;
  /**
   * Rows of the list, from the CommandItem model.
   * @default []
   */
  items?: CommandItem[] | undefined;
  /**
   * Placeholder of the search field.
   * @default "Type a command or search"
   */
  placeholder?: string | undefined;
  /**
   * Shown when no item matches.
   * @default "No results."
   */
  emptyText?: string | undefined;
  /**
   * Escape and scrim press close the palette.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Accessible name of the dialog.
   * @default "Command palette"
   */
  ariaLabel?: string | undefined;
  /**
   * Element that opens the palette. Typed: receives `open` and `toggle()`.
   */
  triggerSlot?: (ctx: { open: boolean; toggle: () => void }) => import("@solidjs/web").JSX.Element;
  /**
   * Content below the list, such as a footer hint.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * A command was chosen. Closes the palette.
   */
  onSelect?: ((value: string) => void) | undefined;
}

export interface CommandItem {
  /**
   * Identifier passed to `select`.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Visible text.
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
   * Heading the item is listed under. Empty means no group.
   * @default ""
   */
  group?: string | undefined;
  /**
   * Keyboard shortcut keys shown at the end.
   * @default []
   */
  kbds?: string[] | undefined;
  /**
   * Not selectable.
   * @default false
   */
  disabled?: boolean | undefined;
}
// END GENERATED from spec/components/CommandPalette.json
