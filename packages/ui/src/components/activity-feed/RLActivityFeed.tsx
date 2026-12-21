import type { Component } from "solid-js";
import type { ActivityFeedProps } from "./activity-feed.types";
import { RLActivityFeedTheme } from "../../themes.generated";

const OMIT_KEYS = ["items", "hasMore", "onLoadMore"] as const;

// The root only: the part layout of ActivityFeed is not written yet, so every other prop is accepted and left unused.
export const RLActivityFeed: Component<ActivityFeedProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLActivityFeedTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
