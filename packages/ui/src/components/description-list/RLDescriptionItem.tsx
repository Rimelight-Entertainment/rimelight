import type { Component } from "solid-js";
import type { RLDescriptionItemProps } from "./description-list.types";
import { RLDescriptionListTheme } from "../../themes.generated";

/**
 * One term and its value, a part of RLDescriptionList. The children are the value, so it can hold any content.
 */
export const RLDescriptionItem: Component<RLDescriptionItemProps> = (props) => {
  const { Tag, classes, rest, children } = RLDescriptionListTheme.setup(props, {
    as: "div",
    omit: ["term"],
  });

  return (
    <Tag
      class={props.class ? `${classes().item} ${props.class}` : classes().item}
      data-slot="item"
      {...rest}
    >
      <dt class={classes().term} data-slot="term">
        {props.term}
      </dt>
      <dd class={classes().value} data-slot="value">
        {children()}
      </dd>
    </Tag>
  );
};
