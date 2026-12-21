import type { Component } from "solid-js";
import type { FileTileProps } from "./file-tile.types";
import { RLFileTileTheme } from "../../themes.generated";

// The root only: the part layout of FileTile is not written yet, so every other prop is accepted and left unused.
export const RLFileTile: Component<FileTileProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLFileTileTheme.setup(props);
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
