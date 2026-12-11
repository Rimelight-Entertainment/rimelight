import type { Component } from "solid-js";
import type { RLDashboardResizeHandleProps } from "./dashboard-resize-handle.types";
import { RLDashboardResizeHandleTheme } from "../../themes.generated";

export const RLDashboardResizeHandle: Component<RLDashboardResizeHandleProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLDashboardResizeHandleTheme.setup(props);

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} role="separator" {...rest}>
      <span data-slot="grip" class={classes().grip} />
      {children()}
    </Tag>
  );
};
