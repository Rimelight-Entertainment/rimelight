import type { Component } from "solid-js";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { Portal } from "@solidjs/web";
import type {
  CommandItem,
  CommandPaletteRow,
  RLCommandPaletteProps,
} from "./command-palette.types";
import { RLCommandPaletteTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";
import { RLIcon } from "../icon/RLIcon";
import { uiT } from "../../locale";

const OMIT_KEYS = [
  "open",
  "query",
  "items",
  "placeholder",
  "emptyText",
  "dismissible",
  "ariaLabel",
  "rowHeight",
  "triggerSlot",
  "onUpdateOpen",
  "onSelect",
  "onUpdateQuery",
] as const;

const matches = (item: CommandItem, query: string): boolean => {
  if (!query) return true;
  return [item.label, item.description, item.group, item.route, item.category, item.value].some(
    (field) => field?.toLowerCase().includes(query),
  );
};

/**
 * Searchable command list in a modal popup. The trigger opens it; a choice reports `onSelect` and
 * closes it. Rows are filtered by the query and grouped under their `group` heading.
 */
export const RLCommandPalette: Component<RLCommandPaletteProps> = (props) => {
  const { Tag, classes, rest, slots, children, theme } = RLCommandPaletteTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["triggerSlot"] as const,
  });

  const [open, setOpen] = createControllable<boolean>(
    () => props.open,
    false,
    (next) => props.onUpdateOpen?.(next),
  );

  const [query, setQuery] = createSignal(props.query ?? "");
  createEffect(
    () => props.query,
    (q) => {
      setQuery(q ?? "");
    },
  );
  const [highlighted, setHighlighted] = createSignal(0);

  const rows = createMemo<CommandPaletteRow[]>(() => {
    const q = query().trim().toLowerCase();
    const out: CommandPaletteRow[] = [];
    let lastGroup = "";
    for (const item of props.items ?? []) {
      if (!matches(item, q)) continue;
      const group = item.group ?? "";
      if (group && group !== lastGroup) out.push({ kind: "group", label: group });
      lastGroup = group;
      out.push({ kind: "item", item, value: item.value ?? "" });
    }
    return out;
  });

  const selectable = createMemo(() => rows().filter((r) => r.kind === "item" && !r.item.disabled));

  const selected = () => {
    const at = selectable()[highlighted()];
    return at?.kind === "item" ? at : undefined;
  };

  const toggle = () => {
    setOpen(!open());
    setHighlighted(0);
  };

  const close = () => setOpen(false);

  const choose = (value: string) => {
    close();
    props.onSelect?.(value);
  };

  const moveHighlight = (step: number) => {
    const count = selectable().length;
    if (count === 0) return;
    setHighlighted((h) => (h + step + count) % count);
  };

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open() && (props.dismissible ?? true)) close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const onListKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveHighlight(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveHighlight(-1);
    } else if (e.key === "Enter") {
      const target = selectable()[highlighted()];
      if (target?.kind === "item") choose(target.value);
    }
  };

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} {...rest}>
      {renderSlot(slots.triggerSlot(), { open: open(), toggle })}
      <Show when={open()}>
        <Portal>
          <div
            class={classes().scrim}
            data-slot="scrim"
            onClick={() => {
              if (props.dismissible ?? true) close();
            }}
          />
          <div
            class={classes().panel}
            data-slot="panel"
            data-theme={theme()}
            role="dialog"
            aria-modal="true"
            aria-label={props.ariaLabel || uiT("command-palette.label")}
            onKeyDown={onListKeyDown}
          >
            <input
              type="text"
              class={classes().label}
              data-slot="input"
              role="combobox"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-label={uiT("command-palette.input")}
              placeholder={props.placeholder ?? "Type a command or search"}
              value={query()}
              onInput={(e) => {
                setQuery(e.currentTarget.value);
                props.onUpdateQuery?.(e.currentTarget.value);
                setHighlighted(0);
              }}
              autofocus
            />
            <div role="listbox" data-slot="list">
              <Show
                when={rows().length > 0}
                fallback={
                  <div class={classes().empty} data-slot="empty">
                    {props.emptyText ?? "No results."}
                  </div>
                }
              >
                <For each={rows()}>
                  {(row) => (
                    <>
                      <Show when={row.kind === "group" ? row : undefined}>
                        {(group) => (
                          <div class={classes().group} data-slot="group" role="presentation">
                            {group().label}
                          </div>
                        )}
                      </Show>
                      <Show when={row.kind === "item" ? row : undefined}>
                        {(entry) => (
                          <CommandRow
                            item={entry().item}
                            rowHeight={props.rowHeight ?? 36}
                            highlighted={selected()?.value === entry().value}
                            classes={classes()}
                            onPick={() => choose(entry().value)}
                          />
                        )}
                      </Show>
                    </>
                  )}
                </For>
              </Show>
            </div>
            {children()}
          </div>
        </Portal>
      </Show>
    </Tag>
  );
};

/** One row of the list: label, description, route or category caption, and shortcut keys. */
const CommandRow = (rowProps: {
  item: CommandItem;
  rowHeight: number;
  highlighted: boolean;
  classes: Record<"item" | "label" | "description" | "caption" | "kbd", string>;
  onPick: () => void;
}) => {
  const c = () => rowProps.classes;
  return (
    <div
      role="option"
      class={c().item}
      data-slot="item"
      data-highlighted={rowProps.highlighted ? "" : undefined}
      aria-selected={rowProps.highlighted ? "true" : "false"}
      aria-disabled={rowProps.item.disabled ? "true" : undefined}
      data-disabled={rowProps.item.disabled ? "" : undefined}
      style={{ "--rl-row-height": `${rowProps.rowHeight}px` }}
      onClick={() => {
        if (!rowProps.item.disabled) rowProps.onPick();
      }}
    >
      <Show when={rowProps.item.icon}>{(icon) => <RLIcon name={icon()} data-slot="icon" />}</Show>
      <span data-slot="text">
        <span class={c().label} data-slot="label">
          {rowProps.item.label}
        </span>
        <Show when={rowProps.item.description}>
          <span class={c().description} data-slot="description">
            {rowProps.item.description}
          </span>
        </Show>
      </span>
      <Show when={rowProps.item.category}>
        <span class={c().caption} data-slot="caption">
          {rowProps.item.category}
        </span>
      </Show>
      <Show when={rowProps.item.route}>
        <span class={c().caption} data-slot="route">
          {rowProps.item.route}
        </span>
      </Show>
      <For each={rowProps.item.kbds ?? []}>
        {(key) => (
          <kbd class={c().kbd} data-slot="kbd">
            {key}
          </kbd>
        )}
      </For>
    </div>
  );
};
