import { For, Show, createSignal, createEffect, type Component } from "solid-js";
import type { QuickActionProps } from "./quick-action.types";
import { RLQuickActionTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = ["categories", "itemCount", "openRequest", "onItemPicked"] as const;

// The launcher menu. Each change of `openRequest` opens it; picking an enabled item fires itemPicked and closes it.
// `itemCount` is only the Slint menu height, so the web menu sizes itself and ignores it.
export const RLQuickAction: Component<QuickActionProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLQuickActionTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const [open, setOpen] = createSignal(false);

  // `prev` is unset on the first run, so mounting does not open the menu.
  createEffect(
    () => props.openRequest ?? 0,
    (request, prev) => {
      if (prev !== undefined && request !== prev) setOpen(true);
    },
  );

  const empty = () =>
    (props.categories ?? []).every((category) => (category.items ?? []).length === 0);

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === "Escape") setOpen(false);
      }}
      {...rest}
    >
      <Show when={open()}>
        <div class={classes().panel} role="menu" data-slot="panel" data-part="panel">
          <For each={props.categories ?? []}>
            {(category) => (
              <div role="group">
                <div class={classes().category} data-slot="category" data-part="category">
                  {category.title}
                </div>
                <For each={category.items ?? []}>
                  {(item) => (
                    <RLButton
                      variant="unstyled"
                      type="button"
                      role="menuitem"
                      class={classes().item}
                      disabled={!item.enabled}
                      title={!item.enabled ? item.hint || undefined : undefined}
                      data-slot="item"
                      data-part="item"
                      onClick={() => {
                        if (!item.enabled) return;
                        setOpen(false);
                        props.onItemPicked?.(item.id ?? "");
                      }}
                    >
                      <Show when={item.icon}>
                        <RLIcon name={item.icon ?? ""} size="sm" />
                      </Show>
                      <span class={classes().itemLabel} data-slot="itemLabel" data-part="itemLabel">
                        {item.label}
                      </span>
                      <Show when={!item.enabled && item.hint}>
                        <span class={classes().hint} data-slot="hint" data-part="hint">
                          {item.hint}
                        </span>
                      </Show>
                    </RLButton>
                  )}
                </For>
              </div>
            )}
          </For>
          <Show when={empty()}>
            <div class={classes().empty} data-slot="empty" data-part="empty">
              No actions
            </div>
          </Show>
        </div>
      </Show>
      {children()}
    </Tag>
  );
};
