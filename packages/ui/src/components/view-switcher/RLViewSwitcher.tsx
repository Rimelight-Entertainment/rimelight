import type { Component } from "solid-js";
import type { ViewSwitcherProps } from "./view-switcher.types";
import { RLViewSwitcherTheme } from "../../themes.generated";

const OMIT_KEYS = ["options", "active", "accessibleName", "triggerHeight", "onPicked"] as const;

// The root only: the part layout of ViewSwitcher is not written yet, so every other prop is accepted and left unused.
export const RLViewSwitcher: Component<ViewSwitcherProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLViewSwitcherTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
