import type { Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { RLGridContext, RLGridProps } from "./grid.types";
import { RLGridTheme } from "../../themes.generated";

const OMIT_KEYS = [
  "count",
  "cols",
  "gap",
  "stagger",
  "staggerOffset",
  "cellHeight",
  "children",
] as const;

export const RLGrid: Component<RLGridProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLGridTheme.setup(props, { omit: OMIT_KEYS });

  // The cells flow in the theme's CSS grid (its columns follow the breakpoints). The caller places each cell with
  // `cellStyle`, which gives the stagger: every second cell (index 1, 3, ...) is lowered by `staggerOffset`.
  const cellStyle = (index: number): JSX.CSSProperties => {
    const offset = props.stagger === true && index % 2 === 1 ? (props.staggerOffset ?? 80) : 0;
    return offset === 0 ? {} : { transform: `translateY(${offset}px)` };
  };

  const context = (): RLGridContext => ({ count: props.count ?? 0, cellStyle });

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} {...rest}>
      {typeof children() === "function"
        ? (children() as (ctx: RLGridContext) => JSX.Element)(context())
        : children()}
    </Tag>
  );
};
