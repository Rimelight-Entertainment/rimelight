import type { Component } from "solid-js";
import type { RadarChartProps } from "./radar-chart.types";
import { RLRadarChartTheme } from "../../themes.generated";

const OMIT_KEYS = ["axes", "steps", "series", "emptyText", "accessibleName"] as const;

// The root only: the part layout of RadarChart is not written yet, so every other prop is accepted and left unused.
export const RLRadarChart: Component<RadarChartProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLRadarChartTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
