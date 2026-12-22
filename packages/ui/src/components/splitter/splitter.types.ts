import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { RLSplitterTheme } from "../../themes.generated";

export type SplitterOrientation = "horizontal" | "vertical";
export type SplitterSize = number | `${number}%` | (string & {});
export type SplitterHandleAction = "resize" | "collapse";

export interface DragState {
  i: number;
  startPos: number;
  startA: number;
  startB: number;
  startSizes: number[];
  moved: boolean;
  cross?: boolean;
}

export interface SplitterTranslations {
  /**
   * Accessible label for a resize handle.
   * @default uiT("splitter.resize")
   */
  resize?: string;
  /**
   * Accessible label for a collapse handle when expanded.
   */
  collapse?: string;
  /**
   * Accessible label for a collapse handle when collapsed.
   */
  expand?: string;
}

/** Rules for one panel. The Splitter places no content: the caller places each panel from the layout values. */
export interface SplitterPanelRule {
  /**
   * Identifier.
   */
  id?: string;
  /**
   * Minimum size (px, or NN%).
   */
  min?: SplitterSize;
  /**
   * Maximum size (px, or NN%). Unset means no maximum.
   */
  max?: SplitterSize;
  /**
   * Whether the panel can be dragged. Default true.
   */
  resizable?: boolean;
  /**
   * Whether the panel can collapse to `collapsibleMin`.
   */
  collapsible?: boolean;
  /**
   * Size left when the panel is collapsed (px, or NN%).
   */
  collapsibleMin?: SplitterSize;
  /**
   * Controlled collapsed state of the panel.
   */
  collapsed?: boolean;
}

/** Layout values the Splitter hands to `contentSlot`, one entry per panel. */
export interface SplitterContentContext {
  /** Size of each panel in px. */
  sizes: number[];
  /** Start of each panel from the container's leading edge, in px. */
  offsets: number[];
  /** Size of each panel as a percentage (0 to 100) of the container. */
  percentages: number[];
  /** Whether each panel is collapsed. */
  collapsed: boolean[];
  /** Whether a handle is being dragged. */
  resizing: boolean;
}

export type RLSplitterProps = InferThemeProps<typeof RLSplitterTheme> & {
  /**
   * Panel rules, in order. Any number of panels; a panel with no rule takes the defaults.
   */
  panels?: readonly SplitterPanelRule[];

  /**
   * Panel sizes, px or NN%. An empty entry shares what is left. After a drag the sizes are written
   * back as percentages (see `onUpdateValue`).
   */
  value?: readonly SplitterSize[];

  /**
   * Step for arrow keys on a focused handle.
   * @default "10%"
   */
  keyboardDelta?: SplitterSize;

  /**
   * What a handle does by default.
   * @default "resize"
   */
  action?: SplitterHandleAction;

  /**
   * Whether handles expose start/end intersection targets for two-axis corner dragging.
   * @default false
   */
  intersection?: boolean;

  /**
   * Icon name on the handle, or `false` to hide it. Empty uses grip-vertical or grip-horizontal.
   */
  handleIcon?: string | false;

  /**
   * Accessible name of the handles. Empty uses the shared `resize` string.
   */
  ariaLabel?: string;

  /**
   * Localized strings override for handle accessibility labels.
   */
  translations?: SplitterTranslations;

  /**
   * Content of the splitter, placed by the caller for each panel.
   */
  contentSlot?: (ctx: SplitterContentContext) => JSX.Element;

  /**
   * Callback fired with exact pixel sizes whenever panel sizes change.
   */
  onUpdateValue?: (sizes: number[]) => void;

  /**
   * A drag started on a handle.
   */
  onResizeStart?: (index: number) => void;

  /**
   * A drag ended on a handle.
   */
  onResizeEnd?: (index: number) => void;

  /**
   * A panel collapsed.
   */
  onCollapse?: (index: number) => void;

  /**
   * A panel expanded.
   */
  onExpand?: (index: number) => void;
};

export interface CrossDragHook {
  orientation: SplitterOrientation;
  start: (e: PointerEvent) => void;
  move: (e: PointerEvent) => void;
  end: (e: PointerEvent) => void;
}

export type HandleElement = HTMLDivElement & {
  __rlCrossDrag?: CrossDragHook;
};

export interface PanelBounds {
  minPx: number;
  maxPx: number;
  rawMinPx: number;
  rawMaxPx: number;
  collapsible: boolean;
  collapsibleMinPx: number;
  resizable: boolean;
}

// BEGIN GENERATED from spec/components/Splitter.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Splitter`, generated from spec/components/Splitter.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface SplitterProps {
  /**
   * Panel rules, in order: limits, resizable, collapsible and the collapsed state. Any number of panels; a panel with no rule takes the defaults.
   * @default []
   */
  panels?: SplitterPanel[] | undefined;
  /**
   * Panel sizes, px or NN%. An empty entry shares what is left. After a drag the Splitter writes the new sizes here as percentages, so panels keep their shares when the container resizes; `updateValue` reports them in px. Controlled: bind with `onUpdateValue`.
   * @default []
   */
  value?: (number | `${number}%`)[] | undefined;
  /**
   * Panels side by side or stacked.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Step for arrow keys on a focused handle: a length in px ('16px') or a percent of the container ('10%').
   * @default "10%"
   */
  keyboardDelta?: string | undefined;
  /**
   * What a handle does by default.
   * @default "resize"
   */
  action?: "resize" | "collapse" | undefined;
  /**
   * Icon on the handle. Empty uses grip-vertical or grip-horizontal.
   * @default ""
   */
  handleIcon?: string | undefined;
  /**
   * Accessible name of the handles. Empty uses the shared `resize` string.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Corner handles that resize both axes.
   * Web only: Corner dragging is not in the Slint spike; planned.
   * @default false
   */
  intersection?: boolean | undefined;
  /**
   * Handle labels.
   * Web only: Web i18n; use the shared locale table (strings) on both sides (review).
   * @default {}
   */
  translations?: object | undefined;
  /**
   * Panel sizes.
   * @default null
   */
  sizes?: number[] | undefined;
  /**
   * Panel start positions.
   * @default null
   */
  offsets?: number[] | undefined;
  /**
   * Panel sizes as percentages.
   * @default null
   */
  percentages?: number[] | undefined;
  /**
   * Which panels are collapsed.
   * @default null
   */
  collapsed?: boolean[] | undefined;
  /**
   * True while a handle is dragged.
   * @default null
   */
  resizing?: boolean | undefined;
  /**
   * Content of the splitter, placed by the caller for each panel. Context: sizes, offsets, percentages and collapsed (one entry per panel, px and percent of the container), resizing while a handle is dragged.
   */
  contentSlot?: (ctx: {
    sizes: number[];
    offsets: number[];
    percentages: number[];
    collapsed: boolean[];
    resizing: boolean;
  }) => import("@solidjs/web").JSX.Element;
  /**
   * Panel sizes changed (pixels).
   */
  onUpdateValue?: ((sizes: number[]) => void) | undefined;
  /**
   * A drag started on a handle.
   */
  onResizeStart?: ((index: number) => void) | undefined;
  /**
   * A drag ended on a handle.
   */
  onResizeEnd?: ((index: number) => void) | undefined;
  /**
   * A panel collapsed.
   */
  onCollapse?: ((index: number) => void) | undefined;
  /**
   * A panel expanded.
   */
  onExpand?: ((index: number) => void) | undefined;
}

export interface SplitterPanel {
  /**
   * Identifier.
   * @default ""
   */
  id?: string | undefined;
  /**
   * Minimum size.
   * @default 0
   */
  min?: number | `${number}%` | undefined;
  /**
   * Maximum size. 0 means no maximum.
   * @default 0
   */
  max?: number | `${number}%` | undefined;
  /**
   * Can be resized by its handle.
   * @default true
   */
  resizable?: boolean | undefined;
  /**
   * Can collapse to collapsibleMin.
   * @default false
   */
  collapsible?: boolean | undefined;
  /**
   * Size left when collapsed.
   * @default 0
   */
  collapsibleMin?: number | `${number}%` | undefined;
  /**
   * Collapsed state. Controlled per panel.
   * @default false
   */
  collapsed?: boolean | undefined;
}
// END GENERATED from spec/components/Splitter.json
