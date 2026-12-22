import type { Component } from "solid-js";
import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import type { ViewSwitcherProps } from "./view-switcher.types";
import { RLViewSwitcherTheme } from "../../themes.generated";
import { RLButton } from "../button/RLButton";
import { uiT } from "../../locale";

const OMIT_KEYS = ["options", "active", "accessibleName", "triggerHeight", "onPicked"] as const;

/**
 * Picker for the current view (list, board, calendar, ...). A trigger shows the current option; the
 * list opens below it. The active option follows `active`, and a pick reports `onPicked`.
 */
export const RLViewSwitcher: Component<ViewSwitcherProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLViewSwitcherTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const [current, setCurrent] = createSignal(props.active ?? 0);
  const [open, setOpen] = createSignal(false);
  let rootRef: HTMLElement | undefined;

  // The caller's `active` wins whenever it changes.
  createEffect(
    () => props.active,
    (active) => {
      setCurrent(active ?? 0);
    },
  );

  const currentOption = () => props.options?.[current()];

  const pick = (index: number) => {
    setCurrent(index);
    setOpen(false);
    props.onPicked?.(index);
  };

  onSettled(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (open() && rootRef && !rootRef.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open()) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  });

  return (
    <Tag
      ref={(el: HTMLElement) => (rootRef = el)}
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      {...rest}
    >
      <RLButton
        type="button"
        variant="ghost"
        color="neutral"
        size="sm"
        aria-haspopup="listbox"
        aria-expanded={open() ? "true" : "false"}
        aria-label={props.accessibleName || uiT("view-switcher.label")}
        data-slot="trigger"
        class={classes().trigger}
        style={{ "--rl-trigger-height": props.triggerHeight ? `${props.triggerHeight}px` : "" }}
        leadingIcon={currentOption()?.icon || undefined}
        label={currentOption()?.label ?? ""}
        trailingIcon="chevron-down"
        onClick={() => setOpen(!open())}
      />

      <Show when={open()}>
        <div
          role="listbox"
          aria-label={props.accessibleName || "View"}
          data-slot="list"
          class={classes().list}
        >
          <For each={props.options ?? []}>
            {(option, index) => (
              <RLButton
                type="button"
                role="option"
                variant={index() === current() ? "soft" : "ghost"}
                color="neutral"
                size="sm"
                aria-selected={index() === current() ? "true" : "false"}
                data-slot="option"
                leadingIcon={option.icon || undefined}
                label={option.label ?? ""}
                onClick={() => pick(index())}
              />
            )}
          </For>
        </div>
      </Show>

      {children()}
    </Tag>
  );
};
