import type { Component } from "solid-js";
import type { RLCommandPaletteProps } from "./command-palette.types";
import { RLCommandPaletteTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";

export const RLCommandPalette: Component<RLCommandPaletteProps> = (props) => {
  const { Tag, classes, rest, slots, children, theme } = RLCommandPaletteTheme.setup(props, {
    omit: ["open", "onUpdateOpen"] as const,
    slots: ["triggerSlot"] as const,
  });
  const [open, setOpen] = createControllable<boolean>(
    () => props.open,
    false,
    (next) => props.onUpdateOpen?.(next),
  );

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} {...rest}>
      {renderSlot(slots.triggerSlot(), { open: open(), toggle: () => setOpen(!open()) })}
      {children()}
    </Tag>
  );
};
