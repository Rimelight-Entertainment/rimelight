import { For, Show, type Component } from "solid-js";
import type { RLTreeProps, TreeItem } from "./tree.types";
import { RLTreeTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";
import { RLAvatar } from "../avatar/RLAvatar";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";
import { uiT } from "../../locale";

const OMIT_KEYS = [
  "items",
  "value",
  "onUpdateValue",
  "expanded",
  "onUpdateExpanded",
  "selected",
  "onUpdateSelected",
  "onPick",
  "onAction",
  "multiple",
  "itemAttrs",
  "itemClass",
] as const;

// The file-type tiles: the colours and glyph of each kind. The same values as the native FileKinds (tile.slint).
const TILE_COLOURS: Record<string, [string, string]> = {
  Folder: ["#FDE047", "#CA8A04"],
  Cloud: ["#BAE6FD", "#0284C7"],
  Desktop: ["#C7D2FE", "#4F46E5"],
  Documents: ["#BFDBFE", "#2563EB"],
  Downloads: ["#A7F3D0", "#059669"],
  Drive: ["#CBD5E1", "#475569"],
  Encrypted: ["#CBD5E1", "#64748B"],
  Archive: ["#FDBA74", "#EA580C"],
  Picture: ["#7DD3FC", "#0284C7"],
  Video: ["#C4B5FD", "#7C3AED"],
  Audio: ["#FDA4AF", "#E11D48"],
  Text: ["#86EFAC", "#16A34A"],
};
const TILE_GLYPHS: Record<string, string> = {
  Folder: "folder",
  Cloud: "cloud",
  Recycle: "trash",
  Desktop: "app-window",
  Documents: "file-text",
  Downloads: "download",
  Drive: "hard-drive",
  Encrypted: "lock",
  Archive: "archive",
  Picture: "image",
  Video: "video",
  Audio: "music",
  Text: "file-text",
};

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
  const select = (item: TreeItem, event?: MouseEvent) => {
    if (item.disabled) return;
    if (props.multiple) {
      // Multiple selection: the caller decides what is chosen, with the modifiers of the press.
      props.onPick?.(
        item.id,
        event?.shiftKey ?? false,
        (event?.ctrlKey || event?.metaKey) ?? false,
      );
    } else {
      props.onUpdateValue?.(item.id);
    }
  };
  const isChosen = (item: TreeItem) =>
    props.multiple ? (props.selected ?? []).includes(item.id) : props.value === item.id;

  const Node: Component<{ item: TreeItem; depth: number }> = (node) => {
    const kind = () => node.item.kind ?? "node";
    const hasChildren = () => (node.item.children?.length ?? 0) > 0;
    const selected = () => isChosen(node.item);

    // A section title or the hint under an empty section: text only.
    if (kind() === "header" || kind() === "hint") {
      return (
        <div
          class={kind() === "header" ? classes().heading : classes().hint}
          data-slot={kind()}
          role="none"
        >
          {node.item.label}
        </div>
      );
    }

    const tileColours = () => (node.item.tile ? TILE_COLOURS[node.item.tile] : undefined);
    return (
      <div class={classes().item} data-slot="item" role="none">
        <div
          class={[classes().row, props.itemClass?.(withDepth(node))].filter(Boolean).join(" ")}
          style={{ "--rl-tree-indent": `${node.depth * 12 + 4}px` }}
          data-slot="row"
          data-disabled={node.item.disabled ? "" : undefined}
          data-current={node.item.current ? "" : undefined}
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
                onClick={(event: MouseEvent) => select(node.item, event)}
              >
                <Show when={tileColours()}>
                  {(colours) => (
                    <span
                      class={classes().tile}
                      data-slot="tile"
                      style={{
                        background: `linear-gradient(${colours()[0]}, ${colours()[1]})`,
                      }}
                    >
                      <RLIcon
                        name={TILE_GLYPHS[node.item.tile ?? ""] ?? "file"}
                        aria-hidden="true"
                      />
                    </span>
                  )}
                </Show>
                <Show when={!node.item.tile && node.item.icon}>
                  {(icon) => (
                    <span class={classes().icon} data-slot="icon">
                      <RLIcon name={icon()} aria-hidden="true" />
                    </span>
                  )}
                </Show>
                <Show when={node.item.avatar}>
                  <span class={classes().icon} data-slot="avatar">
                    <RLAvatar
                      size="sm"
                      alt={node.item.label}
                      text={node.item.avatarText}
                      src={node.item.avatarSrc}
                    />
                  </span>
                </Show>
                <span class={classes().text} data-slot="text">
                  {node.item.label}
                </span>
                <Show when={node.item.detail}>
                  <span class={classes().text} data-slot="detail">
                    {node.item.detail}
                  </span>
                </Show>
              </RLButton>
            }
          >
            {renderSlot(slots.itemSlot(), { item: withDepth(node) })}
          </Show>
          <Show when={node.item.action}>
            <RLButton
              variant="ghost"
              color="neutral"
              type="button"
              class={classes().action}
              data-slot="action"
              aria-label={uiT("tree.remove")}
              onClick={() => props.onAction?.(node.item.id)}
            >
              <RLIcon name="x" aria-hidden="true" />
            </RLButton>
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
