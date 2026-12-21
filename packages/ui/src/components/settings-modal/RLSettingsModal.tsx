import type { Component } from "solid-js";
import type { SettingsModalProps } from "./settings-modal.types";
import { RLSettingsModalTheme } from "../../themes.generated";

const OMIT_KEYS = ["open", "title", "dismissible", "ariaLabel", "onUpdateOpen"] as const;

// The root only: the part layout of SettingsModal is not written yet, so every other prop is accepted and left unused.
export const RLSettingsModal: Component<SettingsModalProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLSettingsModalTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["triggerSlot"] as const,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
