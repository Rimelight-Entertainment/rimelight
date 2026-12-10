import type { Component } from "solid-js";
import type { RLChatShimmerProps } from "./chat-shimmer.types";
import { RLChatShimmerTheme } from "../../themes.generated";

export const RLChatShimmer: Component<RLChatShimmerProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLChatShimmerTheme.setup(props, {
    as: () => "span",
  });

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} {...rest}>
      {children()}
    </Tag>
  );
};
