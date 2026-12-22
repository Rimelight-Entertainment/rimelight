import { For, Show, type Component } from "solid-js";
import type { ActivityFeedProps } from "./activity-feed.types";
import { RLActivityFeedTheme } from "../../themes.generated";
import { RLAvatar } from "../avatar/RLAvatar";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = ["items", "hasMore", "onLoadMore"] as const;

export const RLActivityFeed: Component<ActivityFeedProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLActivityFeedTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      <For each={props.items ?? []}>
        {(item) => (
          <div class={classes().row} data-slot="row" data-part="row">
            <RLAvatar
              class={classes().avatar}
              text={item.initials ?? ""}
              alt={item.actor ?? ""}
              size="sm"
              data-slot="avatar"
              data-part="avatar"
            />
            <div class={classes().body} data-slot="body" data-part="body">
              <span class={classes().actor} data-slot="actor" data-part="actor">
                {item.actor}
              </span>{" "}
              <span class={classes().action} data-slot="action" data-part="action">
                {item.action}
              </span>
              <div class={classes().when} data-slot="when" data-part="when">
                {item.when}
              </div>
            </div>
          </div>
        )}
      </For>
      {children()}
      <Show when={props.hasMore}>
        <RLButton
          class={classes().more}
          variant="soft"
          color="neutral"
          size="sm"
          label="Load more"
          data-slot="more"
          data-part="more"
          onClick={() => props.onLoadMore?.()}
        />
      </Show>
    </Tag>
  );
};
