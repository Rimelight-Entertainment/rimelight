import type { Component } from "solid-js";
import type { ListProps } from "./list.types";
import { RLListTheme } from "../../themes.generated";

const OMIT_KEYS = ["rows", "accessibleName", "focusRow", "onPicked"] as const;

// The root only: the part layout of List is not written yet, so every other prop is accepted and left unused.
export const RLList: Component<ListProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLListTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
