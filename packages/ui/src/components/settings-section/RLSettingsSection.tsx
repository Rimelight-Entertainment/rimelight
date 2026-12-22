import type { Component } from "solid-js";
import { Show } from "solid-js";
import type { SettingsSectionProps } from "./settings-section.types";
import { RLSettingsSectionTheme } from "../../themes.generated";

const OMIT_KEYS = ["title", "description"] as const;

/** A titled group of settings rows. */
export const RLSettingsSection: Component<SettingsSectionProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLSettingsSectionTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      <Show when={props.title}>
        <h3 data-slot="title">{props.title}</h3>
      </Show>
      <Show when={props.description}>
        <p data-slot="description">{props.description}</p>
      </Show>
      {children()}
    </Tag>
  );
};
