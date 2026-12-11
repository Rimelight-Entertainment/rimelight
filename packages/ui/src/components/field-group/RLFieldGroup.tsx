import { onSettled, Show, type Component } from "solid-js";
import type { RLFieldGroupProps } from "./field-group.types";
import { RLFieldGroupTheme } from "../../themes.generated";
import { renderSlot } from "../../slot";

// The group sets the position of each item (SCHEMA: child position is a state set by the parent). Items are the
// group's children other than the leading and trailing slots. `grouped` marks a group of more than one item.
function markItems(group: HTMLElement): void {
  const items = Array.from(group.children).filter((el) => {
    const slot = (el as HTMLElement).dataset["slot"];
    return slot !== "leading" && slot !== "trailing";
  }) as HTMLElement[];
  const last = items.length - 1;
  items.forEach((el, i) => {
    el.toggleAttribute("data-grouped", items.length > 1);
    el.toggleAttribute("data-first", i === 0);
    el.toggleAttribute("data-middle", i > 0 && i < last);
    el.toggleAttribute("data-last", i === last);
  });
}

export const RLFieldGroup: Component<RLFieldGroupProps> = (props) => {
  const { Tag, classes, rest, children, slots, theme } = RLFieldGroupTheme.setup(props, {
    slots: ["leadingSlot", "trailingSlot"] as const,
  });

  const hasLeading = () => Boolean(slots.leadingSlot());
  const hasTrailing = () => Boolean(slots.trailingSlot());

  let group: HTMLElement | undefined;
  onSettled(() => {
    const el = group;
    if (!el) return;
    markItems(el);
    const observer = new MutationObserver(() => markItems(el));
    observer.observe(el, { childList: true });
    return () => observer.disconnect();
  });

  return (
    <Tag
      ref={(el: HTMLElement) => {
        group = el;
      }}
      data-slot="root"
      data-theme={theme()}
      class={classes().root}
      {...rest}
    >
      <Show when={hasLeading()}>
        <div class={classes().leading} data-slot="leading">
          {renderSlot(slots.leadingSlot())}
        </div>
      </Show>
      {children()}
      <Show when={hasTrailing()}>
        <div class={classes().trailing} data-slot="trailing">
          {renderSlot(slots.trailingSlot())}
        </div>
      </Show>
    </Tag>
  );
};
