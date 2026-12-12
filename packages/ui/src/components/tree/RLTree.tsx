import { For, Show, type Component } from "solid-js";
import type { RLTreeProps, TreeItem } from "./tree.types";
import { RLTreeTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";
import { uiT } from "../../locale";

const OMIT_KEYS = [
  "items",
  "value",
  "onUpdateValue",
  "expanded",
  "onUpdateExpanded",
  "itemAttrs",
  "itemClass",
] as const;

// The item as the callbacks see it: its depth is a field of the item.
const withDepth = (node: { item: TreeItem; depth: number }): TreeItem => ({
  ...node.item,
  depth: node.depth,
});

export const RLTree: Component<RLTreeProps> = (props) => {
  const { Tag, classes, rest, slots, theme } = RLTreeTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["itemSlot", "afterSlot"] as const,
  });
  const [expanded, setExpanded] = createControllable<string[]>(
    () => props.expanded,
    [],
    (next) => props.onUpdateExpanded?.(next),
  );
  const isOpen = (id: string) => expanded().includes(id);
  const toggle = (id: string) =>
    setExpanded(isOpen(id) ? expanded().filter((x) => x !== id) : [...expanded(), id]);
  const select = (item: TreeItem) => {
    if (!item.disabled) props.onUpdateValue?.(item.id);
  };

  const Node: Component<{ item: TreeItem; depth: number }> = (node) => {
    const hasChildren = () => (node.item.children?.length ?? 0) > 0;
    const selected = () => props.value === node.item.id;
    return (
      <div class={classes().item} data-slot="item" role="none">
        <div
          class={[classes().row, props.itemClass?.(withDepth(node))].filter(Boolean).join(" ")}
          style={{ "--rl-tree-indent": `${node.depth * 12 + 4}px` }}
          data-slot="row"
          data-disabled={node.item.disabled ? "" : undefined}
          role="treeitem"
          aria-level={node.depth + 1}
          aria-selected={selected() ? "true" : "false"}
          aria-expanded={hasChildren() ? (isOpen(node.item.id) ? "true" : "false") : undefined}
          aria-disabled={node.item.disabled ? "true" : undefined}
          {...(props.itemAttrs?.(withDepth(node)) ?? {})}
        >
          <RLButton
            variant="ghost"
            color="neutral"
            type="button"
            class={classes().toggle}
            data-slot="toggle"
            disabled={!hasChildren()}
            aria-label={isOpen(node.item.id) ? uiT("tree.collapse") : uiT("tree.expand")}
            onClick={() => toggle(node.item.id)}
          >
            <RLIcon
              name={isOpen(node.item.id) ? "chevron-down" : "chevron-right"}
              aria-hidden="true"
            />
          </RLButton>
          <Show
            when={slots.itemSlot()}
            fallback={
              <RLButton
                variant="ghost"
                color="neutral"
                type="button"
                class={classes().label}
                data-slot="label"
                disabled={node.item.disabled}
                onClick={() => select(node.item)}
              >
                <Show when={node.item.icon}>
                  {(icon) => (
                    <span class={classes().icon} data-slot="icon">
                      <RLIcon name={icon()} aria-hidden="true" />
                    </span>
                  )}
                </Show>
                <span class={classes().text} data-slot="text">
                  {node.item.label}
                </span>
              </RLButton>
            }
          >
            {renderSlot(slots.itemSlot(), { item: withDepth(node) })}
          </Show>
        </div>
        <Show when={hasChildren() && isOpen(node.item.id)}>
          <div class={classes().children} data-slot="children" role="group">
            <For each={node.item.children}>
              {(child) => <Node item={child} depth={node.depth + 1} />}
            </For>
          </div>
        </Show>
      </div>
    );
  };

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} role="tree" {...rest}>
      <For each={props.items ?? []}>{(item) => <Node item={item} depth={0} />}</For>
      {renderSlot(slots.afterSlot())}
    </Tag>
  );
};
