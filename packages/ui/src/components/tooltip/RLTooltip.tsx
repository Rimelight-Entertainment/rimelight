import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import type { RLTooltipProps } from "./tooltip.types";
import { RLTooltipTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";

const OMIT_KEYS = ["body", "shortcut", "placement", "open", "onUpdateOpen"] as const;

export const RLTooltip: Component<RLTooltipProps> = (props) => {
  const { Tag, classes, rest, slots, children, theme } = RLTooltipTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["bodySlot"] as const,
  });

  const [isOpen, setOpen] = createControllable(() => props.open, false, props.onUpdateOpen);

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
        tabindex={0}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        {children()}
      </div>

      <div
        class={classes().content}
        data-slot="content"
        data-part="content"
        data-open={isOpen() ? "" : undefined}
        role="tooltip"
      >
        <div class={classes().body} data-slot="body" data-part="body">
          <Show when={slots.bodySlot() !== undefined} fallback={props.body}>
            {renderSlot(slots.bodySlot())}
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
