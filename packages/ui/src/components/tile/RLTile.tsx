import type { Component } from "solid-js";
import type { TileProps } from "./tile.types";
import { RLTileTheme } from "../../themes.generated";

const OMIT_KEYS = ["icon", "title", "detail", "keys", "accent", "onClicked"] as const;

// The root only: the part layout of Tile is not written yet, so every other prop is accepted and left unused.
export const RLTile: Component<TileProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLTileTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
