import type { Component } from "solid-js";
import type { TabStripProps } from "./tab-strip.types";
import { RLTabStripTheme } from "../../themes.generated";

const OMIT_KEYS = [
  "tabs",
  "active",
  "pinnedCount",
  "dropMark",
  "stripHeight",
  "stripBackground",
  "accentUnderline",
  "accessibleName",
  "focusIndex",
  "refocus",
  "refocusTick",
  "onActivated",
  "onClosed",
  "onDragMoved",
  "onDragDropped",
  "onContextRequested",
  "onLeaveRequested",
  "onFocusChanged",
  "onTipChanged",
] as const;

// The root only: the part layout of TabStrip is not written yet, so every other prop is accepted and left unused.
export const RLTabStrip: Component<TabStripProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLTabStripTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
