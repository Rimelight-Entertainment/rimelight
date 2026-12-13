import type { Component } from "solid-js";
import { createSignal, Show } from "solid-js";
import type { RLAvatarProps } from "./avatar.types";
import { RLAvatarTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { renderSlot } from "../../slot";

/**
 * Extract 1-2 initials from alt text, e.g. "Benjamin Canac" -> "BC", "John" -> "J"
 */
function getInitials(alt?: string): string | undefined {
  if (!alt) return undefined;
  const parts = alt.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (first === undefined) return undefined;
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const last = parts[parts.length - 1] ?? first;
  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}

const OMIT_KEYS = [
  "src",
  "alt",
  "icon",
  "text",
  "title",
  "subtitle",
  "indicator",
  "indicatorPosition",
  "indicatorColor",
  "badge",
  "badgeColor",
  "loading",
  "referrerpolicy",
  "crossorigin",
  "decoding",
  "height",
  "width",
  "sizes",
  "srcset",
  "usemap",
  "imgProps",
] as const;

/** The tone variables of a palette (the `rl-color-*` utility), for a part that has a colour of its own. */
function toneStyle(color: string | undefined) {
  if (!color) return undefined;
  return {
    "--rl-bg": `var(--rl-${color}-500)`,
    "--rl-ring": `var(--rl-${color}-500)`,
    "--rl-border": `var(--rl-${color}-500)`,
    "--rl-bg-hover": `var(--rl-${color}-600)`,
    "--rl-text": `var(--rl-${color}-600)`,
  };
}

export const RLAvatar: Component<RLAvatarProps> = (props) => {
  const { Tag, classes, rest, slots, children, theme } = RLAvatarTheme.setup(props, {
    as: "span",
    omit: OMIT_KEYS,
    slots: ["iconSlot", "fallbackSlot", "badgeSlot", "indicatorSlot"] as const,
  });

  const [imageError, setImageError] = createSignal(false);

  const hasImage = () => Boolean(props.src && !imageError());
  const fallbackText = () => props.text || getInitials(props.alt);
  const hasBadge = () => Boolean(props.badge || slots.badgeSlot());

  const renderIcon = () => (
    <Show
      when={slots.iconSlot()}
      fallback={
        <Show when={props.icon}>
          {(icon) => (
            <RLIcon
              name={icon()}
              class={classes().icon}
              data-slot="icon"
              data-part="icon"
              aria-hidden="true"
            />
          )}
        </Show>
      }
    >
      {renderSlot(slots.iconSlot())}
    </Show>
  );

  const renderFallback = () => (
    <span class={classes().fallback} data-slot="fallback" data-part="fallback">
      <Show
        when={slots.fallbackSlot()}
        fallback={
          <Show
            when={slots.iconSlot() || props.icon}
            fallback={
              <Show
                when={fallbackText()}
                fallback={
                  <RLIcon
                    name="user"
                    class={classes().icon}
                    data-slot="icon"
                    data-part="icon"
                    aria-hidden="true"
                  />
                }
              >
                {fallbackText()}
              </Show>
            }
          >
            {renderIcon()}
          </Show>
        }
      >
        {renderSlot(slots.fallbackSlot())}
      </Show>
    </span>
  );

  const renderBadge = () => (
    <span
      class={classes().badge}
      style={toneStyle(props.badgeColor)}
      data-slot="badge"
      data-part="badge"
    >
      <Show when={slots.badgeSlot()} fallback={props.badge}>
        {renderSlot(slots.badgeSlot())}
      </Show>
    </span>
  );

  const renderIndicator = () => (
    <span
      class={classes().indicator}
      style={toneStyle(props.indicatorColor)}
      data-slot="indicator"
      data-part="indicator"
    >
      <Show when={slots.indicatorSlot()} fallback={props.indicator}>
        {renderSlot(slots.indicatorSlot())}
      </Show>
    </span>
  );

  const Root = (rootArgs: { theme: RLAvatarProps["theme"] }) => (
    <Tag
      data-slot="root"
      data-part="root"
      data-theme={rootArgs.theme}
      class={classes().root}
      aria-label={props.title || props.alt}
      role={props.title || (!hasImage() && props.alt) ? "img" : undefined}
      {...rest}
    >
      <Show
        when={children()}
        fallback={
          <Show when={hasImage()} fallback={renderFallback()}>
            <img
              src={props.src}
              alt={props.alt ?? ""}
              class={classes().image}
              data-slot="image"
              data-part="image"
              loading={props.loading}
              referrerpolicy={props.referrerpolicy || undefined}
              crossorigin={props.crossorigin || undefined}
              decoding={props.decoding || undefined}
              height={props.height}
              width={props.width}
              sizes={props.sizes}
              srcset={props.srcset}
              usemap={props.usemap}
              onError={() => setImageError(true)}
              {...props.imgProps}
            />
          </Show>
        }
      >
        {children()}
      </Show>
      <Show when={hasBadge()}>{renderBadge()}</Show>
      <Show when={props.indicator || slots.indicatorSlot()}>{renderIndicator()}</Show>
    </Tag>
  );

  return (
    <Show when={props.title || props.subtitle} fallback={<Root theme={theme()} />}>
      <div class={classes().wrapper} data-slot="wrapper" data-part="wrapper">
        <Root theme={theme()} />
        <div class={classes().text} data-slot="text" data-part="text">
          <Show when={props.title}>
            <span class={classes().title} data-slot="title" data-part="title">
              {props.title}
            </span>
          </Show>
          <Show when={props.subtitle}>
            <span class={classes().subtitle} data-slot="subtitle" data-part="subtitle">
              {props.subtitle}
            </span>
          </Show>
        </div>
      </div>
    </Show>
  );
};
