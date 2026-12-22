import { For, Show, type Component } from "solid-js";
import type { ListboxItemsContext, RLListboxProps } from "./listbox.types";
import { RLListboxTheme } from "../../themes.generated";
import { renderSlot } from "../../slot";
import { createControllable } from "../../controllable";
import { RLIcon } from "../icon/RLIcon";

const OMIT_KEYS = [
  "items",
  "value",
  "onUpdateValue",
  "onActivate",
  "multiple",
  "ariaLabel",
  "itemsSlot",
] as const;

export const RLListbox: Component<RLListboxProps> = (props) => {
  const { Tag, classes, rest, slots, theme } = RLListboxTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["itemsSlot"] as const,
  });

  const [selected, setSelected] = createControllable<string[]>(
    () => props.value,
    [],
    (next) => props.onUpdateValue?.(next),
  );

  const items = () => props.items ?? [];

  // Selects a row: with `multiple` it toggles the row in the set, otherwise it replaces the selection.
  const pick = (value: string) => {
    if (props.multiple) {
      const current = selected();
      setSelected(
        current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
      );
    } else {
      setSelected([value]);
    }
  };

  // Arrow keys move focus between enabled rows; Enter selects the focused row and activates it.
  const handleKeyDown = (event: KeyboardEvent, value: string, disabled: boolean) => {
    const row = event.currentTarget as HTMLElement;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const rows = Array.from(
        row.parentElement?.querySelectorAll<HTMLElement>(
          '[role="option"]:not([aria-disabled="true"])',
        ) ?? [],
      );
      const at = rows.indexOf(row);
      const next = event.key === "ArrowDown" ? at + 1 : at - 1;
      rows[(next + rows.length) % rows.length]?.focus();
    } else if (event.key === "Enter" && !disabled) {
      event.preventDefault();
      pick(value);
      props.onActivate?.(value);
    }
  };

  // The rows the Listbox draws when the caller does not fill `itemsSlot`.
  const defaultRows = () => (
    <For each={items()}>
      {(item) => {
        const value = () => item.value ?? "";
        const isSelected = () => selected().includes(value());
        const isDisabled = () => Boolean(item.disabled);
        // Theme variants are values, not state: each row takes the variant for its own selection and disabled state.
        const themed = RLListboxTheme.use(props, () => ({
          selected: isSelected(),
          disabled: isDisabled(),
        }));
        return (
          <div
            role="option"
            tabindex={isDisabled() ? -1 : 0}
            data-slot="item"
            data-value={item.value}
            data-selected={isSelected() ? "" : undefined}
            aria-selected={isSelected() ? "true" : "false"}
            aria-disabled={isDisabled() ? "true" : undefined}
            class={themed().item}
            onClick={() => {
              if (!isDisabled()) pick(value());
            }}
            onDblClick={() => {
              if (!isDisabled()) props.onActivate?.(value());
            }}
            onKeyDown={(e) => handleKeyDown(e, value(), isDisabled())}
          >
            <Show when={item.icon}>
              <RLIcon
                name={item.icon ?? ""}
                class={themed().icon}
                data-slot="icon"
                aria-hidden="true"
              />
            </Show>
            <div class={themed().body} data-slot="body">
              <span class={themed().label} data-slot="label">
                {item.label}
              </span>
              <Show when={item.description}>
                <span class={themed().description} data-slot="description">
                  {item.description}
                </span>
              </Show>
            </div>
          </div>
        );
      }}
    </For>
  );

  // The rows the caller draws (`itemsSlot`) get the same selection and picks through `select` and `activate`.
  const itemsContext = (): ListboxItemsContext => ({
    items: items(),
    value: selected(),
    multiple: props.multiple === true,
    select: pick,
    activate: (value) => props.onActivate?.(value),
  });

  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      role="listbox"
      aria-multiselectable={props.multiple ? "true" : undefined}
      aria-label={props.ariaLabel || undefined}
      class={classes().root}
      {...rest}
    >
      <Show when={slots.itemsSlot()} fallback={defaultRows()}>
        {renderSlot(slots.itemsSlot(), itemsContext())}
      </Show>
    </Tag>
  );
};
