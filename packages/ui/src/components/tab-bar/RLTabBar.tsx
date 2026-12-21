import type { Component } from "solid-js";
import type { TabBarProps } from "./tab-bar.types";
import { RLTabBarTheme } from "../../themes.generated";

const OMIT_KEYS = ["items", "selected", "onActivated"] as const;

// The root only: the part layout of TabBar is not written yet, so every other prop is accepted and left unused.
export const RLTabBar: Component<TabBarProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLTabBarTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
