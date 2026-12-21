import type { Component } from "solid-js";
import type { SettingsRowProps } from "./settings-row.types";
import { RLSettingsRowTheme } from "../../themes.generated";

const OMIT_KEYS = ["label", "description", "kbds"] as const;

// The root only: the part layout of SettingsRow is not written yet, so every other prop is accepted and left unused.
export const RLSettingsRow: Component<SettingsRowProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLSettingsRowTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
