import type { Component } from "solid-js";
import type { HandleProps } from "./handle.types";
import { RLHandleTheme } from "../../themes.generated";

const OMIT_KEYS = [
  "orientation",
  "disabled",
  "ariaLabel",
  "onDragStart",
  "onDrag",
  "onDragEnd",
] as const;

// The root only: the part layout of Handle is not written yet, so every other prop is accepted and left unused.
export const RLHandle: Component<HandleProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLHandleTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
