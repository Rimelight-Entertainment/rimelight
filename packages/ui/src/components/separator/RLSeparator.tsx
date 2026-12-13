import { createMemo, Show, type Component } from "solid-js";
import type { RLSeparatorProps } from "./separator.types";
import { RLSeparatorTheme } from "../../themes.generated";
import { RLAvatar } from "../avatar/RLAvatar";
import { RLIcon } from "../icon/RLIcon";
import { renderSlot } from "../../slot";

const OMIT_KEYS = ["decorative", "label", "icon", "avatar"] as const;

export const RLSeparator: Component<RLSeparatorProps> = (props) => {
  const { Tag, classes, rest, slots, children, theme } = RLSeparatorTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["avatarSlot", "iconSlot"] as const,
  });

  const isDecorative = createMemo(() => props.decorative ?? true);
  const hasAvatarSlot = createMemo(() => slots.avatarSlot() !== undefined);
  const hasIconSlot = createMemo(() => slots.iconSlot() !== undefined);
  const hasContent = createMemo(() =>
    Boolean(
      props.label || props.icon || props.avatar || hasAvatarSlot() || hasIconSlot() || children(),
    ),
  );

  const avatarProps = createMemo(() => {
    if (hasAvatarSlot() || !props.avatar) return undefined;
    return typeof props.avatar === "string" ? { src: props.avatar } : props.avatar;
  });
  const iconName = createMemo(() => (hasIconSlot() ? undefined : props.icon));

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role={isDecorative() ? "none" : "separator"}
      aria-orientation={isDecorative() ? undefined : (props.orientation ?? "horizontal")}
      {...rest}
    >
      {/* The rule halves: the one before the content is absent when the content is at the start, the one after it when the
          content is at the end (the content is moved there by `order`). */}
      <Show when={!hasContent() || props.position !== "start"}>
        <div class={classes().border} data-slot="border" data-part="border" />
      </Show>

      <Show when={hasContent()}>
        <div class={classes().container} data-slot="container" data-part="container">
          <Show when={hasAvatarSlot()}>{renderSlot(slots.avatarSlot())}</Show>
          <Show when={avatarProps()}>
            {(avatar) => (
              <RLAvatar
                size="xs"
                {...avatar()}
                class={classes().avatar}
                data-slot="avatar"
                data-part="avatar"
              />
            )}
          </Show>

          <Show when={hasIconSlot()}>{renderSlot(slots.iconSlot())}</Show>
          <Show when={iconName()}>
            {(icon) => (
              <span class={classes().icon} data-slot="icon" data-part="icon">
                <RLIcon name={icon()} />
              </span>
            )}
          </Show>

          <span class={classes().label} data-slot="label" data-part="label">
            {props.label}
            {children()}
          </span>
        </div>

        <Show when={props.position !== "end"}>
          <div class={classes().border} data-slot="border" data-part="border" />
        </Show>
      </Show>
    </Tag>
  );
};
