import type { Component } from "solid-js";
import type { RLLabelProps } from "./label.types";
import { RLLabelTheme } from "../../themes.generated";

export const RLLabel: Component<RLLabelProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLLabelTheme.setup(props, {
    as: "label",
    omit: ["for", "disabled"] as const,
  });

  return (
    <Tag
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      data-disabled={props.disabled ? "" : undefined}
      class={classes().root}
      for={props.for}
      {...rest}
    >
      {children()}
    </Tag>
  );
};
