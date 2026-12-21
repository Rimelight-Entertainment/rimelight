import type { Component } from "solid-js";
import type { QuickActionProps } from "./quick-action.types";
import { RLQuickActionTheme } from "../../themes.generated";

const OMIT_KEYS = ["categories", "itemCount", "openRequest", "onItemPicked"] as const;

// The root only: the part layout of QuickAction is not written yet, so every other prop is accepted and left unused.
export const RLQuickAction: Component<QuickActionProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLQuickActionTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
