import { For, type Component } from "solid-js";
import type { ListProps } from "./list.types";
import { RLListTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";

const OMIT_KEYS = ["rows", "accessibleName", "focusRow", "onPicked", "onUpdateFocusRow"] as const;

// One Tab stop. Up and Down move the focus row, Home and End go to the first and last row, Page Up and Page Down move by a
// page. Space picks with a toggle, Enter picks only that row, and a click picks with the click's modifiers.
export const RLList: Component<ListProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLListTheme.setup(props, { omit: OMIT_KEYS });
  const [focusRow, setFocusRow] = createControllable<number>(
    () => props.focusRow,
    0,
    (next) => props.onUpdateFocusRow?.(next),
  );

  const rows = () => props.rows ?? [];
  const count = () => rows().length;
  const pageSize = 10;

  const moveTo = (index: number) => {
    if (count() === 0) return;
    setFocusRow(Math.min(count() - 1, Math.max(0, index)));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (count() === 0) return;
    const current = focusRow();
    switch (event.key) {
      case "ArrowDown":
        moveTo(current + 1);
        break;
      case "ArrowUp":
        moveTo(current - 1);
        break;
      case "Home":
        moveTo(0);
        break;
      case "End":
        moveTo(count() - 1);
        break;
      case "PageDown":
        moveTo(current + pageSize);
        break;
      case "PageUp":
        moveTo(current - pageSize);
        break;
      case " ":
        event.preventDefault();
        props.onPicked?.(current, false, true);
        break;
      case "Enter":
        props.onPicked?.(current, false, false);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="listbox"
      aria-label={props.accessibleName || undefined}
      aria-multiselectable="true"
      tabIndex={count() > 0 ? 0 : -1}
      onKeyDown={onKeyDown}
      {...rest}
    >
      <For each={rows()}>
        {(row, index) => {
          // Rows take the theme for their own selection only, not the list's variant props.
          const rowClass = RLListTheme.use({}, () => ({ selected: !!row.selected }));
          return (
            <div
              class={rowClass().row}
              role="option"
              id={`rl-list-row-${index()}`}
              aria-selected={row.selected ? "true" : "false"}
              data-focus={focusRow() === index() ? "" : undefined}
              data-part="row"
              onClick={(event: MouseEvent) => {
                setFocusRow(index());
                props.onPicked?.(index(), event.shiftKey, event.ctrlKey || event.metaKey);
              }}
            >
              <span class={classes().label} data-part="label">
                {row.label}
              </span>
            </div>
          );
        }}
      </For>
      {children()}
    </Tag>
  );
};
