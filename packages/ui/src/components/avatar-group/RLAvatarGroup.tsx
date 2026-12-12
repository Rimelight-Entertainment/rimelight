import type { Component } from "solid-js";
import { children, For, Show } from "solid-js";
import type { RLAvatarGroupProps } from "./avatar-group.types";
import { RLAvatarGroupTheme } from "../../themes.generated";
import { RLAvatar } from "../avatar/RLAvatar";
import { renderSlot } from "../../slot";

const OMIT_KEYS = ["items", "max"] as const;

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
  const renderedItems = () => {
    const limit = props.max;
    return limit !== undefined ? normalizedItems().slice(0, limit) : normalizedItems();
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
          {(item) => (
            <span class={classes().base} data-slot="base" data-part="base">
              <RLAvatar
                src={item.src}
                alt={item.alt}
                icon={item.icon}
                text={item.text}
                size={props.size}
                color={item.color ?? props.color}
                indicator={item.indicator}
                indicatorPosition={item.indicatorPosition}
                indicatorColor={item.indicatorColor}
                loading={item.loading}
              />
            </span>
          )}
        </For>
      </Show>
    </Tag>
  );
};
