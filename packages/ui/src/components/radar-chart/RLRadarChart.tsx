import { For, Show, type Component } from "solid-js";
import type { RadarChartProps } from "./radar-chart.types";
import { RLRadarChartTheme } from "../../themes.generated";

const OMIT_KEYS = ["axes", "steps", "series", "emptyText", "accessibleName"] as const;

const SIZE = 260;
const CENTRE = SIZE / 2;
const RADIUS = 95;

// A radar (spider) chart. Values run from 0 to `steps`; axis i starts at the top and goes clockwise.
export const RLRadarChart: Component<RadarChartProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLRadarChartTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const axes = () => props.axes ?? [];
  const steps = () => Math.max(1, props.steps ?? 5);
  const series = () => props.series ?? [];

  const point = (index: number, ratio: number) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / axes().length;
    const distance = RADIUS * ratio;
    return `${CENTRE + distance * Math.cos(angle)},${CENTRE + distance * Math.sin(angle)}`;
  };

  const ringPoints = (ring: number) =>
    axes()
      .map((_, index) => point(index, ring / steps()))
      .join(" ");

  const seriesPoints = (values: number[]) =>
    axes()
      .map((_, index) => point(index, Math.min(steps(), Math.max(0, values[index] ?? 0)) / steps()))
      .join(" ");

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="img"
      aria-label={props.accessibleName || undefined}
      {...rest}
    >
      <Show
        when={axes().length >= 3 && series().length > 0}
        fallback={
          <span data-slot="empty" data-part="empty">
            {props.emptyText ?? "No data yet"}
          </span>
        }
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" height="100%" aria-hidden="true">
          <For each={Array.from({ length: steps() }, (_, i) => i + 1)}>
            {(ring) => (
              <polygon
                points={ringPoints(ring)}
                fill="none"
                stroke="currentColor"
                stroke-opacity="0.2"
              />
            )}
          </For>
          <For each={axes()}>
            {(_, index) => (
              <line
                x1={CENTRE}
                y1={CENTRE}
                x2={point(index(), 1).split(",")[0]}
                y2={point(index(), 1).split(",")[1]}
                stroke="currentColor"
                stroke-opacity="0.2"
              />
            )}
          </For>
          <For each={series()}>
            {(entry) => (
              <polygon
                points={seriesPoints(entry.values ?? [])}
                fill={entry.colour || "currentColor"}
                fill-opacity="0.25"
                stroke={entry.colour || "currentColor"}
                stroke-width="2"
              />
            )}
          </For>
          <For each={axes()}>
            {(label, index) => (
              <text
                x={point(index(), 1.15).split(",")[0]}
                y={point(index(), 1.15).split(",")[1]}
                text-anchor="middle"
                dominant-baseline="middle"
                font-size="11"
                fill="currentColor"
              >
                {label}
              </text>
            )}
          </For>
        </svg>
      </Show>
      {children()}
    </Tag>
  );
};
