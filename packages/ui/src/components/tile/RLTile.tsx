import { Show, type Component } from "solid-js";
import type { TileProps } from "./tile.types";
import { RLTileTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";

const OMIT_KEYS = ["icon", "title", "detail", "keys", "accent", "onClicked"] as const;

export const RLTile: Component<TileProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLTileTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      style={{ "--rl-tile-accent": props.accent ?? "" }}
      onClick={() => props.onClicked?.()}
      {...rest}
    >
      <Show when={props.icon}>
        <RLIcon name={props.icon ?? ""} class={classes().icon} data-slot="icon" data-part="icon" />
      </Show>
      <span class={classes().title} data-slot="title" data-part="title">
        {props.title}
      </span>
      <Show when={props.detail}>
        <span class={classes().detail} data-slot="detail" data-part="detail">
          {props.detail}
        </span>
      </Show>
      <Show when={props.keys}>
        <span class={classes().keys} data-slot="keys" data-part="keys">
          {props.keys}
        </span>
      </Show>
      {children()}
    </Tag>
  );
};
