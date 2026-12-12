// BEGIN GENERATED from spec/components/SettingsModal.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `SettingsModal`, generated from spec/components/SettingsModal.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SettingsModalProps {
  /**
   * Whether the dialog is open. Controlled with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
  /**
   * Title shown in the header.
   * @default "Settings"
   */
  title?: string | undefined;
  /**
   * Dialog width.
   * @default "lg"
   */
  size?: "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Closes on Escape, the close control or a scrim click.
   * @default true
   */
  dismissible?: boolean | undefined;
  /**
   * Accessible name of the dialog.
   * @default "Settings"
   */
  ariaLabel?: string | undefined;
  /**
   * Element that opens the dialog. Typed read-only state (`focused`, `hovered`, `pressed`); the dialog opens on the press edge.
   */
  triggerSlot?: (ctx: {
    focused: boolean;
    hovered: boolean;
    pressed: boolean;
    activated: () => void;
    restoreFocus: () => void;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * The SettingsSection parts.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the dialog opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}
// END GENERATED from spec/components/SettingsModal.json
