import type { Component } from "solid-js";
import { For } from "solid-js";
import type { RLHeatmapProps } from "./heatmap.types";
import { RLHeatmapTheme } from "../../themes.generated";
import { uiT } from "../../locale";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = ["weeks", "onPicked"] as const;

export const RLHeatmap: Component<RLHeatmapProps> = (props) => {
  const { Tag, classes, rest, theme } = RLHeatmapTheme.setup(props, { omit: OMIT_KEYS });

  const press = (date: string) => () => props.onPicked?.(date);

  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      <For each={props.weeks ?? []}>
        {(week) => (
          <div class={classes().row} data-slot="row" data-part="row">
            <For each={week.days ?? []}>
              {(day) => {
                const label = `${day.date ?? ""}: ${uiT(day.done ? "heatmap.done" : "heatmap.notDone")}`;
                return (
                  <RLButton
                    variant="unstyled"
                    ariaLabel={label}
                    tooltip={label}
                    class={day.done ? `${classes().cell} ${classes().cellDone}` : classes().cell}
                    data-slot="cell"
                    data-part="cell"
                    data-done={day.done ? "true" : "false"}
                    onClick={press(day.date ?? "")}
                  />
                );
              }}
            </For>
          </div>
        )}
      </For>
    </Tag>
  );
};
