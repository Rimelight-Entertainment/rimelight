import type { Component } from "solid-js";
import { children, For, Show } from "solid-js";
import type { RLAvatarGroupProps } from "./avatar-group.types";
import { RLAvatarGroupTheme } from "../../themes.generated";
import { RLAvatar } from "../avatar/RLAvatar";
import { RLButton } from "../button/RLButton";
import { renderSlot } from "../../slot";

const OMIT_KEYS = ["items", "max", "onSelect"] as const;

export const RLAvatarGroup: Component<RLAvatarGroupProps> = (props) => {
  const {
    Tag,
    classes,
    rest,
    children: childNodes,
    slots,
    theme,
  } = RLAvatarGroupTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["moreSlot"] as const,
  });

  // For props.items mode
  const normalizedItems = () => props.items ?? [];
  // Each rendered entry keeps its index in `items`, which `onSelect` reports.
  const renderedItems = () => {
    const limit = props.max;
    const all = normalizedItems().map((item, index) => ({ item, index }));
    return limit !== undefined ? all.slice(0, limit) : all;
  };
  const hiddenItemCount = () => {
    const limit = props.max;
    if (limit === undefined) return 0;
    return Math.max(0, normalizedItems().length - limit);
  };

  // For children mode
  const resolvedChildren = children(childNodes);
  const childArray = () => resolvedChildren.toArray();

  const visibleChildren = () => {
    const limit = props.max;
    const arr = childArray();
    return limit !== undefined ? arr.slice(0, limit) : arr;
  };

  const hiddenChildCount = () => {
    const limit = props.max;
    if (limit === undefined) return 0;
    return Math.max(0, childArray().length - limit);
  };

  const baseClass = (active: boolean | undefined) =>
    active ? `${classes().base} ${classes().active}` : classes().base;

  return (
    <Tag data-slot="root" data-part="root" data-theme={theme()} class={classes().root} {...rest}>
      <Show
        when={normalizedItems().length > 0}
        fallback={
          <>
            <Show when={hiddenChildCount() > 0}>
              <span class={classes().more} data-slot="more" data-part="more">
                <Show when={slots.moreSlot()} fallback={<>+{hiddenChildCount()}</>}>
                  {renderSlot(slots.moreSlot())}
                </Show>
              </span>
            </Show>
            <For each={[...visibleChildren()].reverse()}>
              {(child) => (
                <span class={classes().base} data-slot="base" data-part="base">
                  {child}
                </span>
              )}
            </For>
          </>
        }
      >
        <Show when={hiddenItemCount() > 0}>
          <span class={classes().more} data-slot="more" data-part="more">
            <Show when={slots.moreSlot()} fallback={<>+{hiddenItemCount()}</>}>
              {renderSlot(slots.moreSlot())}
            </Show>
          </span>
        </Show>
        <For each={[...renderedItems()].reverse()}>
          {(entry) => (
            <Show
              when={props.onSelect !== undefined}
              fallback={
                <span
                  class={baseClass(entry.item.active)}
                  data-slot="base"
                  data-part="base"
                  data-active={entry.item.active ? "" : undefined}
                >
                  <RLAvatar
                    src={entry.item.src}
                    alt={entry.item.alt}
                    icon={entry.item.icon}
                    text={entry.item.text}
                    size={props.size}
                    color={entry.item.color ?? props.color}
                    tint={entry.item.tint}
                    indicator={entry.item.indicator}
                    indicatorPosition={entry.item.indicatorPosition}
                    indicatorColor={entry.item.indicatorColor}
                    loading={entry.item.loading}
                  />
                </span>
              }
            >
              <RLButton
                variant="ghost"
                shape="bare"
                type="button"
                class={baseClass(entry.item.active)}
                data-slot="base"
                data-part="base"
                data-active={entry.item.active ? "" : undefined}
                aria-label={entry.item.alt || undefined}
                onClick={() => props.onSelect?.(entry.index)}
              >
                <RLAvatar
                  src={entry.item.src}
                  alt={entry.item.alt}
                  icon={entry.item.icon}
                  text={entry.item.text}
                  size={props.size}
                  color={entry.item.color ?? props.color}
                  tint={entry.item.tint}
                  indicator={entry.item.indicator}
                  indicatorPosition={entry.item.indicatorPosition}
                  indicatorColor={entry.item.indicatorColor}
                  loading={entry.item.loading}
                />
              </RLButton>
            </Show>
          )}
        </For>
      </Show>
    </Tag>
  );
};
