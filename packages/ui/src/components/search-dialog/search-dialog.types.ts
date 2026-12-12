// BEGIN GENERATED from spec/components/SearchDialog.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `SearchDialog`, generated from spec/components/SearchDialog.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SearchDialogProps {
  /**
   * Whether the dialog is open. Controlled with `onUpdateOpen`.
   * @default false
   */
  open?: boolean | undefined;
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
   * Dialog content: the search field and results.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the dialog opens or closes.
   */
  onUpdateOpen?: ((open: boolean) => void) | undefined;
}
// END GENERATED from spec/components/SearchDialog.json
