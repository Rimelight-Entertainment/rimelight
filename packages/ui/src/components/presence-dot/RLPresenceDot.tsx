import type { Component } from "solid-js";
import type { PresenceDotProps } from "./presence-dot.types";
import { RLPresenceDotTheme } from "../../themes.generated";

const OMIT_KEYS = ["presence", "accessibleName"] as const;

// The root only: the part layout of PresenceDot is not written yet, so every other prop is accepted and left unused.
export const RLPresenceDot: Component<PresenceDotProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLPresenceDotTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
