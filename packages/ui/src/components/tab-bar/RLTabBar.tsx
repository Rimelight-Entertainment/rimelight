import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import type { TabBarProps } from "./tab-bar.types";
import { RLTabBarTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = ["items", "selected", "onActivated", "class"] as const;

/**
 * Bottom bar of tabs for a phone shell: an icon and a label per tab, one selected.
 * The caller sets `selected` from `onActivated`; `children` sit alongside the tabs.
 */
export const RLTabBar: Component<TabBarProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLTabBarTheme.setup(props, { omit: OMIT_KEYS });

  const selectedClasses = RLTabBarTheme.use(props, () => ({ selected: "true" }));
  const idleClasses = RLTabBarTheme.use(props, () => ({ selected: "false" }));

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="tablist"
      {...rest}
    >
      <For each={props.items ?? []}>
        {(item, index) => {
          const isSelected = () => (props.selected ?? -1) === index();
          const itemClasses = () => (isSelected() ? selectedClasses() : idleClasses());
          return (
            <RLButton
              variant="unstyled"
              type="button"
              role="tab"
              class={itemClasses().item}
              data-slot="item"
              data-selected={isSelected() ? "" : undefined}
              aria-selected={isSelected() ? "true" : "false"}
              onClick={() => props.onActivated?.(index())}
            >
              <Show when={isSelected()}>
                <span class={itemClasses().indicator} data-slot="indicator" />
              </Show>
              <Show when={item.icon}>
                {(icon) => <RLIcon name={icon()} class={itemClasses().icon} data-slot="icon" />}
              </Show>
              <span class={itemClasses().label} data-slot="label">
                {item.label}
              </span>
            </RLButton>
          );
        }}
      </For>
      {children()}
    </Tag>
  );
};
