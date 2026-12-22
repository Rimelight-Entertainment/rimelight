import { Show, type Component } from "solid-js";
import type { StatProps } from "./stat.types";
import { RLStatTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";

const OMIT_KEYS = ["label", "value", "delta", "trend", "caption"] as const;

// A KPI tile. The trend icon is a shape (up, down or minus), so the trend is not carried by colour alone.
export const RLStat: Component<StatProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLStatTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const trend = () => props.trend ?? "flat";
  const icon = () =>
    trend() === "up" ? "chevron-up" : trend() === "down" ? "chevron-down" : "minus";

  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      <Show when={props.label}>
        <span class={classes().label} data-slot="label" data-part="label">
          {props.label}
        </span>
      </Show>
      <span class={classes().value} data-slot="value" data-part="value">
        {props.value}
      </span>
      <Show when={props.delta}>
        <span class={classes().delta} data-slot="delta" data-part="delta">
          <RLIcon name={icon()} size="xs" />
          {props.delta}
        </span>
      </Show>
      <Show when={props.caption}>
        <span class={classes().caption} data-slot="caption" data-part="caption">
          {props.caption}
        </span>
      </Show>
      {children()}
    </Tag>
  );
};
