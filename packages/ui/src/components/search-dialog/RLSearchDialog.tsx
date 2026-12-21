import type { Component } from "solid-js";
import type { SearchDialogProps } from "./search-dialog.types";
import { RLSearchDialogTheme } from "../../themes.generated";

const OMIT_KEYS = ["open", "onUpdateOpen"] as const;

// The root only: the part layout of SearchDialog is not written yet, so every other prop is accepted and left unused.
export const RLSearchDialog: Component<SearchDialogProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLSearchDialogTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["triggerSlot"] as const,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
