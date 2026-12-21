import type { Component } from "solid-js";
import type { StatusDotProps } from "./status-dot.types";
import { RLStatusDotTheme } from "../../themes.generated";

const OMIT_KEYS = ["tone", "label", "accessibleName"] as const;

// The root only: the part layout of StatusDot is not written yet, so every other prop is accepted and left unused.
export const RLStatusDot: Component<StatusDotProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLStatusDotTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
