// BEGIN GENERATED from spec/components/Handle.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Handle`, generated from spec/components/Handle.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface HandleProps {
  /**
   * Direction the grip moves: vertical for a column divider.
   * @default "vertical"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Grip size.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Not draggable.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name, for example 'Resize panels'.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Movement of one arrow key press, in px. A key press fires dragStart, one drag and dragEnd.
   * @default "16px"
   */
  keyStep?: number | undefined;
  /**
   * Extra classes on the root element.
   * @default ""
   */
  class?: import("../../types").ClassValue | undefined;
  /**
   * Content rendered inside the handle. The web part layout is not written yet.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when dragging or keyboard resizing starts.
   */
  onDragStart?: (() => void) | undefined;
  /**
   * Movement since the last event, in px.
   */
  onDrag?: ((delta: number) => void) | undefined;
  /**
   * Fires when dragging or keyboard resizing ends.
   */
  onDragEnd?: (() => void) | undefined;
}
// END GENERATED from spec/components/Handle.json
