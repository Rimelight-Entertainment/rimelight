import { For, Show, type Component } from "solid-js";
import type { FieldGroupItem, RLFieldGroupProps } from "./field-group.types";
import { RLFieldGroupTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";
import { RLButton } from "../button/RLButton";
import { RLTooltip } from "../tooltip/RLTooltip";
import { RLDropdownMenu } from "../dropdown-menu/RLDropdownMenu";

const OMIT_KEYS = ["items", "value", "onSelect", "fill", "activeVariant"] as const;

// An item's menu rows: each reports its id to the group when chosen, after its own handler.
const menuRows = (menu: NonNullable<FieldGroupItem["menu"]>, select: (value: string) => void) =>
  menu.map((row) => ({
    ...row,
    onSelect: (e: Event) => {
      row.onSelect?.(e as never);
      select(row.id || row.value || "");
    },
  }));

// A row or column of attached items, one selected. Each item is a model entry, so the group lays out and joins
// the edges itself. The joined edges are marked on each item as data-first and data-last.
export const RLFieldGroup: Component<RLFieldGroupProps> = (props) => {
  const { Tag, classes, rest, theme } = RLFieldGroupTheme.setup(props, { omit: OMIT_KEYS });

  // Theme variants are values, not state: each item takes the variant for its own selection.
  const activeClasses = RLFieldGroupTheme.use(props, () => ({ active: "true" }));
  const idleClasses = RLFieldGroupTheme.use(props, () => ({ active: "false" }));

  const [current, select] = createControllable<string>(
    () => props.value,
    "",
    (next) => props.onSelect?.(next),
  );

  const items = () => props.items ?? [];
  const lastIndex = () => items().length - 1;

  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      data-orientation={props.orientation ?? "horizontal"}
      role="group"
      data-fill={props.fill ? "" : undefined}
      class={classes().root}
      {...rest}
    >
      <For each={items()}>
        {(item, index) => {
          const active = () => current() === (item.value ?? "");
          // Per-item classes: the theme resolved with this item's selection, then the caller's `ui` overrides.
          const itemClasses = () => (active() ? activeClasses() : idleClasses());
          // A menu item is the dropdown's own trigger button; choosing a row reports its id as a press would.
          const rows = () => menuRows(item.menu ?? [], select);
          const menu = () => (
            <RLDropdownMenu
              items={rows()}
              icon={item.icon || undefined}
              label={item.label || undefined}
              aria-label={item["aria-label"] || undefined}
              disabled={item.disabled}
              ui={{ trigger: `${itemClasses().item} border-0 shadow-none` }}
              data-slot="item"
              data-value={item.value}
            />
          );
          const button = () => (
            <RLButton
              type={item.href ? undefined : "button"}
              href={item.href || undefined}
              variant={props.variant}
              size={props.size}
              active={active()}
              activeVariant={props.activeVariant}
              icon={item.icon || undefined}
              label={item.label || undefined}
              ui={{ root: itemClasses().item }}
              data-slot="item"
              data-value={item.value}
              data-active={active() ? "" : undefined}
              data-first={index() === 0 ? "" : undefined}
              data-last={index() === lastIndex() ? "" : undefined}
              aria-pressed={active() ? "true" : "false"}
              aria-label={item["aria-label"] || undefined}
              disabled={item.disabled}
              onClick={() => select(item.value ?? "")}
            />
          );
          const control = () => (item.menu?.length ? menu() : button());
          return (
            <Show when={item.tooltip} fallback={control()}>
              <RLTooltip body={item.tooltip}>{control()}</RLTooltip>
            </Show>
          );
        }}
      </For>
    </Tag>
  );
};
