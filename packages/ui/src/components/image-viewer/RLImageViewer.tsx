import type { Component } from "solid-js";
import type { ImageViewerProps } from "./image-viewer.types";
import { RLImageViewerTheme } from "../../themes.generated";

const OMIT_KEYS = ["ariaLabel"] as const;

// The root only: the part layout of ImageViewer is not written yet, so every other prop is accepted and left unused.
export const RLImageViewer: Component<ImageViewerProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLImageViewerTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
