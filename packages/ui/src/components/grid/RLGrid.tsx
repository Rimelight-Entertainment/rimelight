import { For, type Component } from "solid-js";
import type { RLGridProps } from "./grid.types";
import { RLGridTheme } from "../../themes.generated";

const OMIT_KEYS = ["cols", "gap", "stagger"] as const;

export const RLGrid: Component<RLGridProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLGridTheme.setup(props, { omit: OMIT_KEYS });

  // Each child is a cell. The cell carries the position state (`even` on every second cell), which a
  // native :nth-child cannot give without counting the other children.
  const cells = () => {
    const value = children();
    return (Array.isArray(value) ? value : [value]).filter(
      (child) => child !== undefined && child !== null && child !== false,
    );
  };

  return (
    <Tag class={classes().root} data-slot="root" data-theme={theme()} {...rest}>
      <For each={cells()}>
        {(child, index) => (
          <div
            class={classes().cell}
            data-slot="cell"
            data-even={index() % 2 === 1 ? "" : undefined}
          >
            {child}
          </div>
        )}
      </For>
    </Tag>
  );
};
