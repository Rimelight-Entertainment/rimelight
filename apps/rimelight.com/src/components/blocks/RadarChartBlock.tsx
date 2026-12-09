import { For, Show, type Component } from "solid-js";
import type { BaseBlock } from "@rimelight/cms/blocks";
import { t } from "@rimelight/i18n";
import { CHART_PALETTE } from "@rimelight/ui/constants/chart.ts";

export interface RadarChartBlockProps {
  block: BaseBlock;
  locale?: string;
}

interface RadarAxis {
  label: string;
}

interface RadarSeries {
  name: string;
  values: number[];
}

const VIEW = 360;
const CENTER = VIEW / 2;
const RADIUS = 110;
const LABEL_GAP = 14;
const MAX_SERIES = 6;
const MIN_AXES = 3;

const fmt = (n: number) => n.toFixed(2);

export const RadarChartBlock: Component<RadarChartBlockProps> = (props) => {
  const p = () => (props.block.props || {}) as any;

  const steps = () => {
    const n = Math.round(Number(p().steps ?? 5));
    return Number.isFinite(n) ? Math.min(Math.max(n, 1), 10) : 5;
  };
  const axes = (): RadarAxis[] => (Array.isArray(p().axes) ? p().axes : []);
  const series = (): RadarSeries[] =>
    (Array.isArray(p().series) ? p().series : []).slice(0, MAX_SERIES);
  const count = () => axes().length;
  const isSingle = () => series().length === 1;

  const clampValue = (v: unknown) => {
    const n = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : 0;
    return Math.min(Math.max(n, 0), steps());
  };

  // Corner i sits at angle -90deg + i * 360 / N, so corner 0 is at the top and corners run clockwise.
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / count();
  const pointAt = (i: number, r: number) => ({
    x: CENTER + r * Math.cos(angle(i)),
    y: CENTER + r * Math.sin(angle(i)),
  });
  const ringPoints = (r: number) =>
    Array.from({ length: count() }, (_, i) => pointAt(i, r))
      .map((pt) => `${fmt(pt.x)},${fmt(pt.y)}`)
      .join(" ");

  const labelAnchor = (i: number) => {
    const c = Math.cos(angle(i));
    if (c > 0.3) return "start";
    if (c < -0.3) return "end";
    return "middle";
  };
  const labelBaseline = (i: number) => {
    const s = Math.sin(angle(i));
    if (s > 0.5) return "hanging";
    if (s < -0.5) return "alphabetic";
    return "middle";
  };

  const seriesColor = (index: number) => CHART_PALETTE[index % CHART_PALETTE.length]!;

  const vertices = (s: RadarSeries) =>
    axes().map((axis, i) => {
      const value = clampValue(s.values?.[i]);
      const pt = pointAt(i, (RADIUS * value) / steps());
      return { x: pt.x, y: pt.y, value, axis: axis.label };
    });

  const ringNumbers = () => Array.from({ length: steps() }, (_, k) => k + 1);

  return (
    <div
      class="cms-radar-chart my-6 rounded-xl border border-default bg-elevated p-4 text-highlighted"
      data-block-id={props.block.id}
    >
      <Show
        when={count() >= MIN_AXES}
        fallback={<p class="text-sm italic text-muted">{t("app.text.radar-chart-empty")}</p>}
      >
        <svg
          viewBox={`0 0 ${VIEW} ${VIEW}`}
          class="mx-auto block w-full max-w-md overflow-visible"
          role="img"
          aria-label={axes()
            .map((a) => a.label)
            .join(", ")}
        >
          {/* Rings */}
          <For each={ringNumbers()}>
            {(k) => (
              <polygon
                points={ringPoints((RADIUS * k) / steps())}
                fill="none"
                stroke="currentColor"
                stroke-opacity="0.15"
                stroke-width="1"
              />
            )}
          </For>

          {/* Spokes */}
          <For each={axes()}>
            {(_axis, i) => {
              const end = () => pointAt(i(), RADIUS);
              return (
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={fmt(end().x)}
                  y2={fmt(end().y)}
                  stroke="currentColor"
                  stroke-opacity="0.15"
                  stroke-width="1"
                />
              );
            }}
          </For>

          {/* Ring numbers along the first spoke */}
          <For each={ringNumbers()}>
            {(k) => {
              const pt = () => pointAt(0, (RADIUS * k) / steps());
              return (
                <text
                  x={fmt(pt().x + 4)}
                  y={fmt(pt().y - 2)}
                  font-size="9"
                  fill="currentColor"
                  fill-opacity="0.6"
                >
                  {k}
                </text>
              );
            }}
          </For>

          {/* Series polygons */}
          <For each={series()}>
            {(s, si) => {
              const color = () => seriesColor(si());
              const pts = () => vertices(s);
              return (
                <g>
                  <polygon
                    points={pts()
                      .map((v) => `${fmt(v.x)},${fmt(v.y)}`)
                      .join(" ")}
                    fill={color()}
                    fill-opacity="0.18"
                    stroke={color()}
                    stroke-width="2"
                    stroke-linejoin="round"
                  />
                  <For each={pts()}>
                    {(v) => (
                      <circle cx={fmt(v.x)} cy={fmt(v.y)} r="3" fill={color()}>
                        <title>{`${s.name} · ${v.axis}: ${v.value}`}</title>
                      </circle>
                    )}
                  </For>
                </g>
              );
            }}
          </For>

          {/* Axis labels; with one series the current value is shown next to the label */}
          <For each={axes()}>
            {(axis, i) => {
              const pt = () => pointAt(i(), RADIUS + LABEL_GAP);
              const text = () =>
                isSingle()
                  ? `${axis.label} ${clampValue(series()[0]?.values?.[i()])}`
                  : axis.label;
              return (
                <text
                  x={fmt(pt().x)}
                  y={fmt(pt().y)}
                  text-anchor={labelAnchor(i())}
                  dominant-baseline={labelBaseline(i())}
                  font-size="12"
                  fill="currentColor"
                >
                  {text()}
                </text>
              );
            }}
          </For>
        </svg>

        <Show when={series().length > 1}>
          <ul class="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted">
            <For each={series()}>
              {(s, si) => (
                <li class="flex items-center gap-1.5">
                  <span
                    class="inline-block size-2.5 shrink-0 rounded-sm"
                    style={{ background: seriesColor(si()) }}
                  />
                  {s.name}
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Show>
    </div>
  );
};

export default RadarChartBlock;
