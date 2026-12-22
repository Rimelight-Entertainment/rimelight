import type { SlotRenderer } from "../../types";
import type { InferThemeProps } from "../../resolver";
import type { RLStepperTheme } from "../../themes.generated";

export interface StepperItem {
  /**
   * Title rendered under the indicator.
   */
  title?: string | undefined;
  /**
   * Description rendered under the title.
   */
  description?: string | undefined;
  /**
   * Panel content rendered for this step.
   */
  content?: string | undefined;
  /**
   * Icon name rendered inside the indicator when no `indicatorSlot` is set.
   */
  icon?: string | undefined;
  /**
   * Value that identifies the step. Defaults to the item's index.
   */
  value?: string | number | undefined;
  /**
   * Disables this step.
   * @default false
   */
  disabled?: boolean | undefined;
}

export type StepperState = "completed" | "active" | "inactive";

export interface StepperItemContext {
  /**
   * The step being rendered.
   */
  item: StepperItem;
  /**
   * Zero-based position of the step.
   */
  index: number;
}

export interface StepperSlotContext extends StepperItemContext {
  /**
   * Progress of the step relative to the active one.
   */
  state: StepperState;
}

export type RLStepperProps = InferThemeProps<typeof RLStepperTheme> &
  Pick<StepperProps, "doneClickable"> & {
    /**
     * The steps to render.
     */
    items?: StepperItem[] | undefined;
    /**
     * Active step value. Setting it makes the component controlled. Pair with `onUpdateValue`.
     */
    value?: string | number | undefined;
    /**
     * Called with the value of the step the user activates.
     */
    onUpdateValue?: ((value: string | number) => void) | undefined;
    /**
     * When `true`, steps beyond the next one cannot be activated.
     * @default true
     */
    linear?: boolean | undefined;
    /**
     * Disables every step.
     * @default false
     */
    disabled?: boolean | undefined;
    /**
     * Called when the user moves forward to a step.
     */
    onNext?: ((ctx: { index: number; value: string | number }) => void) | undefined;
    /**
     * Called when the user moves back to a step.
     */
    onPrev?: ((ctx: { index: number; value: string | number }) => void) | undefined;
    /**
     * Custom indicator content per step. Replaces the icon or number.
     */
    indicatorSlot?: SlotRenderer<StepperSlotContext> | undefined;
    /**
     * Custom wrapper content per step. Replaces the title and description.
     */
    wrapperSlot?: SlotRenderer<StepperItemContext> | undefined;
  };

// BEGIN GENERATED from spec/components/Stepper.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Stepper`, generated from spec/components/Stepper.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface StepperProps {
  /**
   * Steps, in order.
   * @default []
   */
  items?: StepItem[] | undefined;
  /**
   * Active step value. Controlled: bind with `onUpdateValue`. Empty means the first step.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Steps beyond the next one cannot be activated.
   * @default true
   */
  linear?: boolean | undefined;
  /**
   * Disables every step.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Layout of the steps.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical" | undefined;
  /**
   * Size of the indicators and spacing.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * A complete step can be activated to go back to it. False makes complete steps fixed.
   * @default true
   */
  doneClickable?: boolean | undefined;
  /**
   * Replaces the icon or number in a step. Context: item, index and state.
   */
  indicatorSlot?: ((item: StepItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Replaces the title and description of a step. Context: item and index.
   */
  wrapperSlot?: ((item: StepItem) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * The user activated a step.
   */
  onUpdateValue?: ((value: string) => void) | undefined;
  /**
   * Moved forward to a step.
   */
  onNext?: ((index: number, value: string) => void) | undefined;
  /**
   * Moved back to a step.
   */
  onPrev?: ((index: number, value: string) => void) | undefined;
}

export interface StepItem {
  /**
   * Identifier. Empty falls back to the index.
   * @default ""
   */
  value?: string | undefined;
  /**
   * Title under the indicator.
   * @default ""
   */
  title?: string | undefined;
  /**
   * Description under the title.
   * @default ""
   */
  description?: string | undefined;
  /**
   * Icon in the indicator when no number is shown.
   * @default ""
   */
  icon?: string | undefined;
  /**
   * Panel text for the step.
   * @default ""
   */
  content?: string | undefined;
  /**
   * Disables this step.
   * @default false
   */
  disabled?: boolean | undefined;
}
// END GENERATED from spec/components/Stepper.json
