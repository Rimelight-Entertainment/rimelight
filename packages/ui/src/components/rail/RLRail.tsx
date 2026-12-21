import type { Component } from "solid-js";
import type { RailProps } from "./rail.types";
import { RLRailTheme } from "../../themes.generated";

const OMIT_KEYS = ["items", "badges", "selected", "onActivated"] as const;

// The root only: the part layout of Rail is not written yet, so every other prop is accepted and left unused.
export const RLRail: Component<RailProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLRailTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
