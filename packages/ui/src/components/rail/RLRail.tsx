import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import type { RailProps } from "./rail.types";
import { RLRailTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = ["items", "badges", "selected", "onActivated", "class"] as const;

/**
 * Icon rail: a column of app sections, one selected. The caller sets `selected` from `onActivated`.
 */
export const RLRail: Component<RailProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLRailTheme.setup(props, { omit: OMIT_KEYS });

  // Theme variants are values, not state: each item takes the variant for its own selection.
  const selectedClasses = RLRailTheme.use(props, () => ({ selected: "true" }));
  const idleClasses = RLRailTheme.use(props, () => ({ selected: "false" }));

  const badgeText = (count: number, text: string) => text || String(count);

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="navigation"
      {...rest}
    >
      <For each={props.items ?? []}>
        {(item, index) => {
          const isSelected = () => (props.selected ?? 0) === index();
          const itemClasses = () => (isSelected() ? selectedClasses() : idleClasses());
          const badge = () => props.badges?.[index()];
          const hasBadge = () => (badge()?.count ?? 0) > 0;
          const label = () => {
            const b = badge();
            return hasBadge() && b?.noun
              ? `${item.label}, ${b.count} ${b.noun}`
              : (item.label ?? "");
          };
          return (
            <RLButton
              variant="unstyled"
              type="button"
              class={itemClasses().item}
              data-slot="item"
              data-selected={isSelected() ? "" : undefined}
              aria-label={label()}
              aria-current={isSelected() ? "page" : undefined}
              onClick={() => props.onActivated?.(index())}
            >
              <Show when={isSelected()}>
                <span class={itemClasses().indicator} data-slot="indicator" />
              </Show>
              <Show when={item.icon}>
                {(icon) => <RLIcon name={icon()} class={itemClasses().icon} data-slot="icon" />}
              </Show>
              <Show when={hasBadge()}>
                <span class={classes().badge} data-slot="badge" aria-hidden="true">
                  {badgeText(badge()?.count ?? 0, badge()?.text ?? "")}
                </span>
              </Show>
            </RLButton>
          );
        }}
      </For>
      {children()}
    </Tag>
  );
};
