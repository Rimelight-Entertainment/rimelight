import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import type { SettingsRowProps } from "./settings-row.types";
import { RLSettingsRowTheme } from "../../themes.generated";

const OMIT_KEYS = ["label", "description", "kbds"] as const;

/**
 * One setting: a label and an optional description, with its control as the children. Keyboard
 * shortcut rows pass `kbds` for the key column.
 */
export const RLSettingsRow: Component<SettingsRowProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLSettingsRowTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      <span data-slot="text">
        <span data-slot="label">{props.label}</span>
        <Show when={props.description}>
          <span data-slot="description">{props.description}</span>
        </Show>
      </span>
      <Show when={(props.kbds ?? []).length > 0}>
        <span data-slot="kbds">
          <For each={props.kbds ?? []}>{(key) => <kbd data-slot="kbd">{key}</kbd>}</For>
        </span>
      </Show>
      {children()}
    </Tag>
  );
};
