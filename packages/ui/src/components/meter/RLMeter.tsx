import type { Component } from "solid-js";
import type { RLMeterProps } from "./meter.types";
import { RLMeterTheme } from "../../themes.generated";

const OMIT_KEYS = ["value", "min", "max", "ariaLabel"] as const;

export const RLMeter: Component<RLMeterProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLMeterTheme.setup(props, { omit: OMIT_KEYS });

  const min = () => props.min ?? 0;
  const max = () => props.max ?? 1;
  const value = () => props.value ?? 0;

  const percent = () => {
    const span = max() - min();
    if (!(span > 0)) return 0;
    const clamped = Math.min(max(), Math.max(min(), value()));
    return ((clamped - min()) / span) * 100;
  };

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="meter"
      aria-label={props.ariaLabel}
      aria-valuemin={min()}
      aria-valuemax={max()}
      aria-valuenow={value()}
      {...rest}
    >
      <div
        class={classes().indicator}
        style={{ "--rl-meter": `${percent()}%` }}
        data-slot="indicator"
        data-part="indicator"
      />
      {children()}
    </Tag>
  );
};
