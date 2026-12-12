import { For, type Component } from "solid-js";
import type { RLListboxProps } from "./listbox.types";
import { RLListboxTheme } from "../../themes.generated";
import { renderSlot } from "../../slot";

export const RLListbox: Component<RLListboxProps> = (props) => {
  const { Tag, classes, rest, slots, children, theme } = RLListboxTheme.setup(props, {
    omit: ["items", "value"] as const,
    slots: ["itemSlot"] as const,
  });

  return (
    <Tag class={classes().root} data-slot="root" data-theme={theme()} role="listbox" {...rest}>
      <For each={props.items ?? []}>
        {(item, index) => {
          const selected = () => props.value?.includes(item.value ?? "") ?? false;
          return (
            <div
              role="option"
              data-slot="item"
              aria-selected={selected() ? "true" : "false"}
              aria-disabled={item.disabled ? "true" : undefined}
            >
              {renderSlot(slots.itemSlot(), { item, index: index(), selected: selected() }) ??
                item.label}
            </div>
          );
        }}
      </For>
      {children()}
    </Tag>
  );
};
