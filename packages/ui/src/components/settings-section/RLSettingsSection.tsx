import type { Component } from "solid-js";
import type { SettingsSectionProps } from "./settings-section.types";
import { RLSettingsSectionTheme } from "../../themes.generated";

const OMIT_KEYS = ["title", "description"] as const;

// The root only: the part layout of SettingsSection is not written yet, so every other prop is accepted and left unused.
export const RLSettingsSection: Component<SettingsSectionProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLSettingsSectionTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
