import type { InputMenuItem, InputMenuRow, RLInputMenuProps } from "./input-menu.types";
import { RLInputMenuTheme } from "../../themes.generated";
import {
  createMemo,
  createSignal,
  For,
  Show,
  onSettled,
  createEffect,
  type Component,
} from "solid-js";
import { RLIcon } from "../icon/RLIcon";
import { RLAvatar } from "../avatar/RLAvatar";
import { RLLabel } from "../label/RLLabel";
import { RLButton } from "../button/RLButton";
import { createControllable } from "../../controllable";
import { uiT } from "../../locale";

const OMIT_KEYS = [
  "items",
  "value",
  "onUpdateValue",
  "onUpdateOpen",
  "placeholder",
  "disabled",
  "name",
  "label",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "invalid",
  "filterPlaceholder",
  "noResultsText",
  "maxVisible",
  "bottomLimit",
  "ariaLabel",
] as const;

// Height of one result row and of the filter field, in rem. Used to size the list and to decide flipping.
const ROW_REM = 2.25;
const FILTER_REM = 2.75;

// The leading mark of an item: a picture, else initials in a square, else an icon. Empty when it has none.
const ItemMark: Component<{
  item: InputMenuItem;
  classes: { avatar: string; badge: string; markIcon: string };
}> = (markProps) => {
  return (
    <>
      <Show when={markProps.item.avatar}>
        <RLAvatar
          src={markProps.item.avatar}
          alt=""
          size="xs"
          data-slot="item-avatar"
          class={markProps.classes.avatar}
        />
      </Show>
      <Show when={!markProps.item.avatar && markProps.item.badge}>
        <span data-slot="item-badge" class={markProps.classes.badge}>
          {markProps.item.badge}
        </span>
      </Show>
      <Show when={!markProps.item.avatar && !markProps.item.badge && markProps.item.icon}>
        <RLIcon
          name={markProps.item.icon ?? ""}
          data-slot="item-leading-icon"
          aria-hidden="true"
          class={markProps.classes.markIcon}
        />
      </Show>
    </>
  );
};

export const RLInputMenu: Component<RLInputMenuProps> = (props) => {
  const { Tag, classes, rest, children, theme, id } = RLInputMenuTheme.setup(props, {
    omit: OMIT_KEYS,
    idPrefix: "rl-input-menu",
  });

  const disabledFlag = () => (props.disabled ? "" : undefined);

  const normalizedItems = createMemo<InputMenuItem[]>(() =>
    (props.items ?? []).map((item) =>
      typeof item === "string" ? { label: item, value: item } : item,
    ),
  );

  const [currentValue, setCurrentValue] = createControllable<string>(
    () => props.value,
    "",
    (next) => props.onUpdateValue?.(next),
  );

  const selectedItem = createMemo(() =>
    normalizedItems().find((item) => item.value === currentValue()),
  );

  const visibleLabel = createMemo(() => {
    if (props.placeholder && (currentValue() === "" || currentValue() === "undefined")) {
      return props.placeholder;
    }
    return selectedItem()?.label ?? props.placeholder ?? uiT("input-menu.placeholder");
  });

  const [open, setOpen] = createSignal(false);
  const [query, setQuery] = createSignal("");
  // Where the list opens: below the trigger, or above it when `bottomLimit` leaves no room below.
  const [placement, setPlacement] = createSignal<"bottom" | "top">("bottom");
  const contentClasses = RLInputMenuTheme.use(props, () => ({ side: placement() }));

  let searchRef: HTMLInputElement | undefined;
  let wrapperRef: HTMLDivElement | undefined;

  const filteredItems = createMemo(() => {
    const q = query().toLowerCase().trim();
    if (!q) return normalizedItems();
    return normalizedItems().filter((item) => item.label.toLowerCase().includes(q));
  });

  // Rows of the list: a group heading above the first item of each run that has a group.
  const rows = createMemo<InputMenuRow[]>(() => {
    const out: InputMenuRow[] = [];
    let lastGroup = "";
    for (const item of filteredItems()) {
      if (item.group && item.group !== lastGroup) out.push({ kind: "group", label: item.group });
      lastGroup = item.group ?? "";
      out.push({ kind: "item", item });
    }
    return out;
  });

  const listMaxHeight = () => `${(props.maxVisible ?? 8) * ROW_REM}rem`;

  const setOpenState = (next: boolean) => {
    if (next) measurePlacement();
    setOpen(next);
    props.onUpdateOpen?.(next);
  };

  // Opens upward when the list would run past `bottomLimit`. The estimate is the visible rows plus the filter field.
  const measurePlacement = () => {
    const limit = props.bottomLimit ?? 0;
    if (!limit || !wrapperRef) {
      setPlacement("bottom");
      return;
    }
    const rowCount = Math.min(rows().length, props.maxVisible ?? 8);
    const estimatePx = (rowCount * ROW_REM + FILTER_REM) * 16;
    const bottom = wrapperRef.getBoundingClientRect().bottom;
    setPlacement(bottom + estimatePx > limit ? "top" : "bottom");
  };

  const selectItem = (item: InputMenuItem) => {
    if (item.disabled) return;
    setCurrentValue(item.value);
    setQuery("");
    setOpenState(false);
  };

  const handleTriggerClick = (e: MouseEvent) => {
    e.stopPropagation();
    if (props.disabled) return;
    setOpenState(!open());
  };

  const handleItemClick = (e: MouseEvent, item: InputMenuItem) => {
    e.stopPropagation();
    selectItem(item);
  };

  createEffect(
    () => open(),
    (isOpen) => {
      if (isOpen) searchRef?.focus();
    },
  );

  onSettled(() => {
    const handleDocumentClick = () => {
      setOpenState(false);
    };
    document.addEventListener("click", handleDocumentClick);
    return () => document.removeEventListener("click", handleDocumentClick);
  });

  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      class={classes().root}
      data-disabled={disabledFlag()}
      data-invalid={props.invalid ? "" : undefined}
      {...rest}
    >
      <Show when={props.label}>
        <RLLabel for={id()} class={classes().label} data-slot="label">
          {props.label}
        </RLLabel>
      </Show>

      <div
        class={classes().wrapper}
        data-slot="wrapper"
        data-input-menu-wrapper
        ref={(el) => (wrapperRef = el)}
      >
        <RLButton
          id={id()}
          variant="outline"
          color="neutral"
          class={classes().trigger}
          data-slot="trigger"
          data-input-menu-trigger
          data-invalid={props.invalid ? "" : undefined}
          disabled={props.disabled}
          aria-label={props.ariaLabel || props["aria-label"]}
          aria-labelledby={props["aria-labelledby"]}
          aria-describedby={props["aria-describedby"]}
          aria-haspopup="listbox"
          aria-expanded={open() ? "true" : "false"}
          aria-invalid={props.invalid ? "true" : undefined}
          onClick={handleTriggerClick}
        >
          <span data-input-menu-value class={classes().value}>
            <ItemMark item={selectedItem() ?? { label: "", value: "" }} classes={classes()} />
            {visibleLabel()}
          </span>
          <RLIcon
            name="chevrons-up-down"
            class={classes().triggerIcon}
            data-slot="trigger-icon"
            aria-hidden="true"
          />
        </RLButton>

        <Show when={open()}>
          <div
            class={contentClasses().content}
            data-input-menu-dropdown
            data-slot="content"
            data-side={placement()}
          >
            <input
              type="text"
              class={classes().input}
              placeholder={props.filterPlaceholder || "Search"}
              data-input-menu-search
              ref={(el) => (searchRef = el)}
              onInput={(e) => setQuery(e.currentTarget.value)}
            />
            <div
              class={classes().items}
              role="listbox"
              data-slot="items"
              data-input-menu-items
              style={{ "--rl-list-max-height": listMaxHeight() }}
            >
              <Show
                when={rows().length > 0}
                fallback={
                  <div data-slot="empty" role="presentation" class={classes().empty}>
                    {props.noResultsText || uiT("input-menu.no-results")}
                  </div>
                }
              >
                <For each={rows()}>
                  {(row) => (
                    <>
                      <Show when={row.kind === "group" ? row : undefined}>
                        {(group) => (
                          <div role="presentation" data-slot="group" class={classes().group}>
                            {group().label}
                          </div>
                        )}
                      </Show>
                      <Show when={row.kind === "item" ? row : undefined}>
                        {(entry) => (
                          <div
                            class={classes().item}
                            role="option"
                            aria-selected={entry().item.value === currentValue() ? "true" : "false"}
                            aria-disabled={entry().item.disabled ? "true" : undefined}
                            data-slot="item"
                            data-value={entry().item.value}
                            data-label={entry().item.label}
                            data-disabled={entry().item.disabled ? "" : undefined}
                            data-input-menu-item
                            onClick={(e) => handleItemClick(e, entry().item)}
                          >
                            <ItemMark item={entry().item} classes={classes()} />
                            <span class={classes().itemText} data-slot="item-text">
                              {entry().item.label}
                            </span>
                            <Show when={entry().item.value === currentValue()}>
                              <RLIcon
                                name="check"
                                class={classes().itemIcon}
                                data-slot="item-icon"
                                aria-hidden="true"
                              />
                            </Show>
                          </div>
                        )}
                      </Show>
                    </>
                  )}
                </For>
              </Show>
            </div>
          </div>
        </Show>
      </div>

      <input type="hidden" name={props.name} value={currentValue()} data-input-menu-hidden-input />
      {children()}
    </Tag>
  );
};
