import type { Component } from "solid-js";
import type { RLDescriptionListProps } from "./description-list.types";
import { RLDescriptionListTheme } from "../../themes.generated";

/**
 * Container of DescriptionItem parts. Renders a `dl`; each item is a `div` group of `dt` and `dd`.
 */
export const RLDescriptionList: Component<RLDescriptionListProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLDescriptionListTheme.setup(props, {
    as: "dl",
  });

  return (
    <Tag class={classes().root} data-slot="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
