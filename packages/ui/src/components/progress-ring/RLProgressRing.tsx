import type { Component } from "solid-js";
import type { ProgressRingProps } from "./progress-ring.types";
import { RLProgressRingTheme } from "../../themes.generated";

// The root only: the part layout of ProgressRing is not written yet, so every other prop is accepted and left unused.
export const RLProgressRing: Component<ProgressRingProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLProgressRingTheme.setup(props);
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
