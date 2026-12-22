import { createMemo, createSignal, For, Show, type Component } from "solid-js";
import type { ComponentProps } from "@solidjs/web";
import { RLAvatar } from "../avatar/RLAvatar";
import { RLBadge } from "../badge/RLBadge";
import { RLButton } from "../button/RLButton";
import { RLIcon } from "../icon/RLIcon";
import { renderSlot } from "../../slot";
import { uiT } from "../../locale";
import { RLSelectTheme } from "../../themes.generated";
import type { ItemRun, NormalizedItem, RLSelectItem, RLSelectProps } from "./select.types";

const OMIT_KEYS = [
  "id",
  "name",
  "value",
  "placeholder",
  "disabled",
  "required",
  "multiple",
  "items",
  "leadingIcon",
  "clearable",
  "maxVisible",
  "bottomLimit",
  "onChange",
  "onBlur",
  "ref",
] as const;

// Height of one menu row, per size, in px. The menu's height limit (`maxVisible`) and the flip (`bottomLimit`) count rows
// at this height.
const ROW_HEIGHT_PX: Record<string, number> = { xs: 28, sm: 32, md: 36, lg: 40, xl: 44 };
const rowHeightFor = (size: string): number => ROW_HEIGHT_PX[size] ?? ROW_HEIGHT_PX["md"] ?? 36;
const DEFAULT_MAX_VISIBLE = 8;
// Gap between the trigger and the menu, px (the Slint `space-1`).
const MENU_GAP_PX = 4;

export const RLSelect: Component<RLSelectProps> = (props) => {
  const { Tag, classes, rest, slots, id, children, theme } = RLSelectTheme.setup(props, {
    slots: ["leadingSlot"] as const,
    omit: OMIT_KEYS,
  });

  let selectRef: HTMLSelectElement | undefined;

  const normalizedItems = createMemo((): NormalizedItem[] =>
    (props.items ?? []).map((item: RLSelectItem | string) =>
      typeof item === "string"
        ? { label: item, value: item, disabled: false, icon: "", badge: "", group: "", avatar: "" }
        : {
            label: String(item.label ?? item.value ?? ""),
            value: String(item.value ?? ""),
            disabled: item.disabled === true,
            icon: item.icon ?? "",
            badge: item.badge ?? "",
            group: item.group ?? "",
            avatar: item.avatar ?? "",
          },
    ),
  );

  // Consecutive items with the same group form one run, drawn under one group heading (`optgroup`).
  const runs = createMemo((): ItemRun[] => {
    const out: ItemRun[] = [];
    for (const item of normalizedItems()) {
      const last = out[out.length - 1];
      if (last && last.group === item.group) last.items.push(item);
      else out.push({ group: item.group, items: [item] });
    }
    return out;
  });

  const leadingIconName = createMemo(() => props.leadingIcon ?? "");
  const showPlaceholder = createMemo(() => Boolean(props.placeholder) && !props.multiple);
  const iconLayout = createMemo(() => props.layout === "icon");

  const [internalValue, setInternalValue] = createSignal<RLSelectProps["value"]>(undefined);
  const currentValue = createMemo(() =>
    props.value !== undefined ? props.value : internalValue(),
  );

  const currentValueStr = createMemo(() => {
    const val = currentValue();
    return val !== undefined ? String(val) : undefined;
  });

  // The chosen item, whose icon, avatar or badge replaces `leadingIcon` in the trigger.
  const selectedItem = createMemo(() => {
    const value = currentValueStr();
    if (value === undefined || value === "") return undefined;
    return normalizedItems().find((item) => item.value === value);
  });

  // The chosen item's icon, avatar or badge, when it has one: it takes the place of `leadingIcon` in the trigger.
  const leadingDecoration = createMemo((): NormalizedItem | undefined => {
    const item = selectedItem();
    return item && (item.avatar || item.icon || item.badge) ? item : undefined;
  });

  const rowHeight = createMemo(() => rowHeightFor(props.size ?? "md"));
  const maxVisible = createMemo(() => props.maxVisible ?? DEFAULT_MAX_VISIBLE);

  // Set when the menu must open above the trigger: `bottomLimit` is the window y the menu must stay above.
  const [menuAbove, setMenuAbove] = createSignal(false);

  const updateMenuPlacement = () => {
    const limit = props.bottomLimit ?? 0;
    const el = selectRef;
    if (!el || limit <= 0) {
      setMenuAbove(false);
      return;
    }
    const rows = Math.min(maxVisible(), normalizedItems().length + (showPlaceholder() ? 1 : 0));
    const menuHeight = rows * rowHeight();
    const bottom = el.getBoundingClientRect().bottom;
    setMenuAbove(bottom + MENU_GAP_PX + menuHeight > limit);
  };

  // Computed per row so <For> keeps the same item objects when only the selection changes.
  const isOptionSelected = (optionValue: string) => {
    const val = currentValue();
    if (Array.isArray(val)) return val.map(String).includes(optionValue);
    return val === undefined ? undefined : String(val) === optionValue;
  };

  const handleChange = (e: Event & { currentTarget: HTMLSelectElement }) => {
    setInternalValue(e.currentTarget.value);
    props.onChange?.(e);
  };

  // Clears the choice through the native control, so the change reaches `onChange` like a pick does.
  const clear = () => {
    if (!selectRef) return;
    selectRef.value = "";
    selectRef.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const canClear = () =>
    props.clearable === true &&
    !props.disabled &&
    !props.multiple &&
    currentValueStr() !== undefined &&
    currentValueStr() !== "";

  const renderItemDecoration = (item: NormalizedItem) => (
    <>
      <Show when={item.avatar}>
        <RLAvatar src={item.avatar} alt="" size="xs" data-item-deco="avatar" />
      </Show>
      <Show when={!item.avatar && item.icon}>
        <RLIcon name={item.icon} size="sm" data-item-deco="icon" />
      </Show>
      <Show when={!item.avatar && !item.icon && item.badge}>
        <RLBadge
          label={item.badge}
          color="neutral"
          variant="subtle"
          size="xs"
          data-item-deco="badge"
        />
      </Show>
    </>
  );

  const renderOption = (item: NormalizedItem) => (
    <option
      value={item.value}
      disabled={item.disabled}
      selected={isOptionSelected(item.value)}
      class={classes().option}
      data-slot="option"
    >
      {renderItemDecoration(item)}
      {item.label}
    </option>
  );

  return (
    <Tag class={classes().root} data-slot="root" data-theme={theme()}>
      <select
        id={id()}
        name={props.name}
        disabled={props.disabled}
        required={props.required}
        multiple={props.multiple}
        value={currentValueStr()}
        ref={(el: HTMLSelectElement) => {
          selectRef = el;
          if (typeof props.ref === "function") props.ref(el);
        }}
        onBlur={props.onBlur}
        class={classes().select}
        data-slot="select"
        data-variant={iconLayout() ? "icon" : undefined}
        data-menu-above={menuAbove() ? "" : undefined}
        style={{
          "--rl-select-max-visible": String(maxVisible()),
          "--rl-select-row-height": `${rowHeight()}px`,
        }}
        {...(rest as ComponentProps<"select">)}
        onChange={handleChange}
        onPointerDown={updateMenuPlacement}
        onKeyDown={(e: KeyboardEvent) => {
          if (props.clearable === true && (e.key === "Backspace" || e.key === "Delete")) {
            e.preventDefault();
            if (canClear()) clear();
            return;
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
            updateMenuPlacement();
          }
        }}
      >
        {/* The select button. <selectedcontent> mirrors the chosen option, so the closed control shows its label. */}
        <RLButton
          variant="unstyled"
          shape="bare"
          justify={iconLayout() ? "center" : "start"}
          class={classes().trigger}
          data-slot="trigger"
        >
          <Show
            when={slots.leadingSlot()}
            fallback={
              <Show when={leadingDecoration() ?? props.leadingIcon}>
                <span class={classes().leading} data-slot="leading">
                  <Show
                    when={leadingDecoration()}
                    fallback={
                      <RLIcon
                        name={leadingIconName()}
                        size="sm"
                        class={classes().icon}
                        data-slot="icon"
                      />
                    }
                  >
                    {(item) => renderItemDecoration(item())}
                  </Show>
                </span>
              </Show>
            }
          >
            <span class={classes().leading} data-slot="leading">
              {renderSlot(slots.leadingSlot())}
            </span>
          </Show>
          <selectedcontent class={classes().label} data-slot="label" />
          <Show when={canClear()}>
            <span
              role="button"
              aria-label={uiT("input.clear")}
              data-slot="clear"
              onPointerDown={(e: PointerEvent) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e: MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                clear();
              }}
            >
              <RLIcon name="x" size="sm" aria-hidden="true" />
            </span>
          </Show>
          <RLIcon name="chevron-down" class={classes().chevron} data-slot="chevron" />
        </RLButton>

        <Show when={showPlaceholder()}>
          <option
            value=""
            disabled
            selected={!currentValue()}
            class={classes().option}
            data-slot="option"
          >
            {props.placeholder}
          </option>
        </Show>

        <Show
          when={children()}
          fallback={
            <For each={runs()}>
              {(run) => (
                <Show when={run.group} fallback={<For each={run.items}>{renderOption}</For>}>
                  <optgroup label={run.group} data-slot="group">
                    <For each={run.items}>{renderOption}</For>
                  </optgroup>
                </Show>
              )}
            </For>
          }
        >
          {children()}
        </Show>
      </select>
    </Tag>
  );
};
