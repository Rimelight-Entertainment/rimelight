import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLCompareTheme } from "../../themes.generated";

/** Corner placement for a before or after label. */
export type CompareLabelPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "top-start"
  | "top-end"
  | "bottom-start"
  | "bottom-end";

export type RLCompareProps = InferThemeProps<typeof RLCompareTheme> &
  Pick<CompareProps, "onUpdateValue"> & {
    /**
     * The current value / position of the divider as a percentage (0 to 100).
     * Controlled mode when provided.
     */
    value?: number;

    /**
     * Minimum percentage allowed.
     *
     * @default 0
     */
    min?: number;

    /**
     * Maximum percentage allowed.
     *
     * @default 100
     */
    max?: number;

    /**
     * Step increment for keyboard arrow navigation.
     *
     * @default 1
     */
    step?: number;

    /**
     * Large step increment for PageUp / PageDown keys.
     *
     * @default 10
     */
    largeStep?: number;

    /**
     * Content rendered in the before layer (the clipped top layer).
     * Can be an element or a function receiving the current position percentage.
     */
    beforeLayerSlot?: SlotRenderer<number>;

    /**
     * Content rendered in the after layer (the base layer).
     * Can be an element or a function receiving the current position percentage.
     */
    afterLayerSlot?: SlotRenderer<number>;

    /**
     * Shorthand URL for the before image, used when `beforeLayerSlot` is not provided.
     */
    beforeSrc?: string;

    /**
     * Shorthand URL for the after image, used when `afterLayerSlot` is not provided.
     */
    afterSrc?: string;

    /**
     * Alt text for the before image when `beforeSrc` is used.
     *
     * @default "Before" (localized)
     */
    beforeAlt?: string;

    /**
     * Alt text for the after image when `afterSrc` is used.
     *
     * @default "After" (localized)
     */
    afterAlt?: string;

    /**
     * Label content for the before side.
     */
    beforeLabelSlot?: SlotRenderer;

    /**
     * Label content for the after side.
     */
    afterLabelSlot?: SlotRenderer;

    /**
     * Whether to display before/after labels.
     * Defaults to true when either label slot is provided.
     */
    showLabels?: boolean;

    /**
     * Corner position of the before label.
     *
     * @default "top-left"
     */
    beforeLabelPosition?: CompareLabelPosition;

    /**
     * Corner position of the after label.
     *
     * @default "top-right" when horizontal, "bottom-left" when vertical
     */
    afterLabelPosition?: CompareLabelPosition;

    /**
     * Custom handle element or render function receiving orientation and value.
     */
    handleSlot?: SlotRenderer<{ orientation: "horizontal" | "vertical"; value: number }>;

    /**
     * Icon name for the center handle.
     */
    handleIcon?: string;

    /**
     * Whether to display the handle thumb.
     *
     * @default true
     */
    hasHandle?: boolean;

    /**
     * Whether to display the divider line.
     *
     * @default true
     */
    hasDivider?: boolean;

    /**
     * Whether moving the cursor/pointer over the container updates the divider position without needing to drag.
     *
     * @default false
     */
    hover?: boolean;

    /**
     * Whether to enable automatic back-and-forth sliding animation.
     *
     * @default false
     */
    autoplay?: boolean;

    /**
     * Autoplay cycle duration in milliseconds.
     *
     * @default 3000
     */
    autoplayDuration?: number;

    /**
     * Whether the comparison is locked. Disabled comparisons ignore pointer and keyboard input.
     *
     * @default false
     */
    disabled?: boolean;

    /**
     * Accessible name for the slider handle.
     */
    "aria-label"?: string;

    /**
     * Id of the element that labels the slider handle.
     */
    "aria-labelledby"?: string;

    /**
     * Callback fired when the value changes.
     */
    onUpdateValue?: (value: number) => void;
  };

// BEGIN GENERATED from spec/components/Compare.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Compare`, generated from spec/components/Compare.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CompareProps {
  /**
   * The current value / position of the divider as a percentage (0 to 100). Controlled mode when provided.
   * @default 50
   */
  value?: number | undefined;
  /**
   * Minimum percentage allowed.
   * @default 0
   */
  min?: number | undefined;
  /**
   * Maximum percentage allowed.
   * @default 100
   */
  max?: number | undefined;
  /**
   * Step increment for keyboard arrow navigation.
   * @default 1
   */
  step?: number | undefined;
  /**
   * Large step increment for PageUp / PageDown keys.
   * @default 10
   */
  largeStep?: number | undefined;
  /**
   * Shorthand URL for the before image, used when `beforeLayerSlot` is not provided.
   * @default null
   */
  beforeSrc?: string | undefined;
  /**
   * Shorthand URL for the after image, used when `afterLayerSlot` is not provided.
   * @default null
   */
  afterSrc?: string | undefined;
  /**
   * Alt text for the before image when `beforeSrc` is used.
   * @default "Before"
   */
  beforeAlt?: string | undefined;
  /**
   * Alt text for the after image when `afterSrc` is used.
   * @default "After"
   */
  afterAlt?: string | undefined;
  /**
   * Whether to display before/after labels. Defaults to true when either label slot is provided.
   * @default null
   */
  showLabels?: boolean | undefined;
  /**
   * Corner position of the before label.
   * @default "top-left"
   */
  beforeLabelPosition?: string | undefined;
  /**
   * Corner position of the after label.
   * @default "top-right"
   */
  afterLabelPosition?: string | undefined;
  /**
   * Icon name for the center handle.
   * @default null
   */
  handleIcon?: string | undefined;
  /**
   * Whether to display the handle thumb.
   * @default true
   */
  hasHandle?: boolean | undefined;
  /**
   * Whether to display the divider line.
   * @default true
   */
  hasDivider?: boolean | undefined;
  /**
   * Whether moving the cursor/pointer over the container updates the divider position without needing to drag.
   * @default false
   */
  hover?: boolean | undefined;
  /**
   * Whether to enable automatic back-and-forth sliding animation.
   * @default false
   */
  autoplay?: boolean | undefined;
  /**
   * Autoplay cycle duration in milliseconds.
   * @default 3000
   */
  autoplayDuration?: number | undefined;
  /**
   * Whether the comparison is locked. Disabled comparisons ignore pointer and keyboard input.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * @default "solid"
   */
  variant?: "solid" | "outline" | "subtle" | "ghost" | undefined;
  /**
   * Accessible name for the slider handle.
   * @default null
   */
  ariaLabel?: string | undefined;
  /**
   * Content rendered in the before layer (the clipped top layer). Can be an element or a function receiving the current position percentage.
   */
  beforeLayerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered in the after layer (the base layer). Can be an element or a function receiving the current position percentage.
   */
  afterLayerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Label content for the before side.
   */
  beforeLabelSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Label content for the after side.
   */
  afterLabelSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom handle element or render function receiving orientation and value.
   */
  handleSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Callback fired when the value changes.
   */
  onUpdateValue?: ((value: number) => void) | undefined;
}
// END GENERATED from spec/components/Compare.json
