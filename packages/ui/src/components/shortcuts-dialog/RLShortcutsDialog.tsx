import type { Component } from "solid-js";
import type { ShortcutsDialogProps } from "./shortcuts-dialog.types";
import { RLShortcutsDialogTheme } from "../../themes.generated";

const OMIT_KEYS = ["title", "description", "sections", "onClosed"] as const;

// The root only: the part layout of ShortcutsDialog is not written yet, so every other prop is accepted and left unused.
export const RLShortcutsDialog: Component<ShortcutsDialogProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLShortcutsDialogTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
