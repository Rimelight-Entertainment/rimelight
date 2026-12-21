import type { Component } from "solid-js";
import type { StatProps } from "./stat.types";
import { RLStatTheme } from "../../themes.generated";

const OMIT_KEYS = ["label", "value", "delta", "trend", "caption"] as const;

// The root only: the part layout of Stat is not written yet, so every other prop is accepted and left unused.
export const RLStat: Component<StatProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLStatTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
