import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import type { RLTimelineProps, TimelineEntriesContext, TimelineItem } from "./timeline.types";
import { RLTimelineTheme } from "../../themes.generated";
import { renderSlot } from "../../slot";
import { RLAvatar } from "../avatar/RLAvatar";
import { RLIcon } from "../icon/RLIcon";

const OMIT_KEYS = ["items", "size", "orientation", "value", "reverse", "entriesSlot"] as const;

export const RLTimeline: Component<RLTimelineProps> = (props) => {
  const reverse = (): boolean => props.reverse === true;

  const { Tag, classes, rest, slots, children, theme } = RLTimelineTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["entriesSlot"] as const,
    variants: () => ({
      reverse: reverse(),
    }),
  });

  const indicatorUi = () => ({
    icon: classes().indicatorIcon,
    fallback: classes().indicatorFallback,
  });

  const items = (): TimelineItem[] => props.items ?? [];
  const orientation = (): "horizontal" | "vertical" =>
    props.orientation === "horizontal" ? "horizontal" : "vertical";

  const getItemValue = (item: TimelineItem, index: number): string | number => item.value ?? index;

  // Source index of the active entry, -1 when none.
  const activeIndex = (): number => {
    const activeVal = props.value;
    if (activeVal === undefined || items().length === 0) return -1;
    if (typeof activeVal === "string") {
      return items().findIndex((item, idx) => String(getItemValue(item, idx)) === activeVal);
    }
    return reverse() ? items().length - 1 - activeVal : activeVal;
  };

  const getItemState = (index: number): "active" | "completed" | undefined => {
    const currentIndex = activeIndex();
    if (currentIndex === -1) return undefined;
    if (index === currentIndex) return "active";
    if (reverse()) return index > currentIndex ? "completed" : undefined;
    return index < currentIndex ? "completed" : undefined;
  };

  const entriesContext = (): TimelineEntriesContext => ({
    items: items(),
    activeIndex: activeIndex(),
    reverse: reverse(),
  });

  // The built-in rows, in display order.
  const defaultEntries = () => (
    <For each={items()}>
      {(item, index) => {
        const state = () => getItemState(index());
        const isLast = () => index() === items().length - 1;

        return (
          <div
            data-slot="item"
            class={classes().item}
            data-completed={state() === "completed" ? "" : undefined}
            data-current={state() === "active" ? "" : undefined}
          >
            <div data-slot="container" class={classes().container}>
              <span data-slot="indicator" class={classes().indicator}>
                <RLAvatar
                  size={props.size ?? "md"}
                  src={item.avatar?.src}
                  alt={item.avatar?.alt}
                  ui={indicatorUi()}
                >
                  <Show when={item.icon}>{(icon) => <RLIcon name={icon()} />}</Show>
                </RLAvatar>
              </span>

              <Show when={!isLast()}>
                <div
                  data-slot="separator"
                  class={classes().separator}
                  data-orientation={orientation()}
                />
              </Show>
            </div>

            <div data-slot="wrapper" class={classes().wrapper}>
              <Show when={item.date}>
                <div data-slot="date" class={classes().date}>
                  {item.date}
                </div>
              </Show>
              <Show when={item.title}>
                <div data-slot="title" class={classes().title}>
                  {item.title}
                </div>
              </Show>
              <Show when={item.description}>
                <div data-slot="description" class={classes().description}>
                  {item.description}
                </div>
              </Show>
            </div>
          </div>
        );
      }}
    </For>
  );

  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      class={classes().root}
      data-orientation={orientation()}
      {...rest}
    >
      <Show
        when={slots.entriesSlot()}
        fallback={
          <Show when={items().length > 0} fallback={children()}>
            {defaultEntries()}
          </Show>
        }
      >
        {renderSlot(slots.entriesSlot(), entriesContext())}
      </Show>
    </Tag>
  );
};
