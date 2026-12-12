import type { Component } from "solid-js";
import { createSignal, For, Show } from "solid-js";
import type { RLTooltipProps } from "./tooltip.types";
import { RLTooltipTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";

const OMIT_KEYS = ["body", "shortcut", "placement", "open", "onUpdateOpen"] as const;

export const RLTooltip: Component<RLTooltipProps> = (props) => {
  const { Tag, classes, rest, slots, children, theme } = RLTooltipTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["triggerSlot", "contentSlot"] as const,
  });

  const [isOpen, setOpen] = createControllable(() => props.open, false, props.onUpdateOpen);

  const [focused, setFocused] = createSignal(false);
  const [hovered, setHovered] = createSignal(false);
  const [pressed, setPressed] = createSignal(false);
  let triggerEl: HTMLDivElement | undefined;

  return (
    <Tag
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      data-placement={props.placement ?? "top"}
      class={classes().root}
      {...rest}
    >
      <div
        class={classes().trigger}
        data-slot="trigger"
        data-part="trigger"
        ref={(el) => {
          triggerEl = el;
        }}
        tabindex={0}
        onMouseEnter={() => {
          setHovered(true);
          setOpen(true);
        }}
        onMouseLeave={() => {
          setHovered(false);
          setPressed(false);
          setOpen(false);
        }}
        onFocus={() => {
          setFocused(true);
          setOpen(true);
        }}
        onBlur={() => {
          setFocused(false);
          setOpen(false);
        }}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        <Show when={slots.triggerSlot() !== undefined} fallback={children()}>
          {renderSlot(slots.triggerSlot(), {
            focused: focused(),
            hovered: hovered(),
            pressed: pressed(),
            restoreFocus: () => triggerEl?.focus(),
          })}
        </Show>
      </div>

      <div
        class={classes().content}
        data-slot="content"
        data-part="content"
        data-open={isOpen() ? "" : undefined}
        role="tooltip"
      >
        <div class={classes().body} data-slot="body" data-part="body">
          <Show when={slots.contentSlot() !== undefined} fallback={props.body}>
            {renderSlot(slots.contentSlot())}
          </Show>
          <Show when={props.shortcut?.length}>
            <span class={classes().shortcut} data-slot="shortcut" data-part="shortcut">
              <For each={props.shortcut}>
                {(key) => (
                  <kbd
                    class={classes().shortcutKey}
                    data-slot="shortcut-key"
                    data-part="shortcutKey"
                  >
                    {key}
                  </kbd>
                )}
              </For>
            </span>
          </Show>
        </div>
      </div>
    </Tag>
  );
};
