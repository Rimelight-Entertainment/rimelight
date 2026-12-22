import type { Component } from "solid-js";
import type { SettingsModalProps } from "./settings-modal.types";
import { RLSettingsModalTheme } from "../../themes.generated";
import type { SlotRenderer } from "../../types";
import { RLModal } from "../modal/RLModal";

const OMIT_KEYS = [
  "open",
  "title",
  "size",
  "dismissible",
  "ariaLabel",
  "triggerSlot",
  "onUpdateOpen",
] as const;

/**
 * Settings dialog: a Modal preset with a title and the SettingsSection parts as its content.
 * The overlay rules are the Modal's.
 */
export const RLSettingsModal: Component<SettingsModalProps> = (props) => {
  const { Tag, classes, rest, children, slots, theme } = RLSettingsModalTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["triggerSlot"] as const,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      <RLModal
        open={props.open}
        title={props.title ?? "Settings"}
        size={props.size ?? "lg"}
        dismissible={props.dismissible ?? true}
        aria-label={props.ariaLabel || "Settings"}
        onUpdateOpen={props.onUpdateOpen}
        triggerSlot={slots.triggerSlot() as SlotRenderer | undefined}
      >
        {children()}
      </RLModal>
    </Tag>
  );
};
