import type { Component } from "solid-js";
import type { AttachmentGridProps } from "./attachment-grid.types";
import { RLAttachmentGridTheme } from "../../themes.generated";

const OMIT_KEYS = ["items", "columns", "tileWidth", "onOpen", "onDownload", "onDelete"] as const;

// The root only: the part layout of AttachmentGrid is not written yet, so every other prop is accepted and left unused.
export const RLAttachmentGrid: Component<AttachmentGridProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLAttachmentGridTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
