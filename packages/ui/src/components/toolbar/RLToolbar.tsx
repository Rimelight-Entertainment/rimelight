import type { Component } from "solid-js";
import type { ToolbarProps } from "./toolbar.types";
import { RLToolbarTheme } from "../../themes.generated";

const OMIT_KEYS = ["items", "accessibleName", "focusIndex", "onActivated"] as const;

// The root only: the part layout of Toolbar is not written yet, so every other prop is accepted and left unused.
export const RLToolbar: Component<ToolbarProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLToolbarTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
