import type { PopoverPlacement, RLPopoverProps } from "./popover.types";
import { RLPopoverTheme } from "../../themes.generated";
import { createEffect, createSignal, Show, onSettled, type Component } from "solid-js";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = ["mode", "open", "triggerLabel", "onUpdateOpen", "panelWidth"] as const;

// Gap between trigger and panel: the theme's `mt-2` / `mb-2` / `ml-2` / `mr-2` (0.5rem).
const GAP = 8;

export const RLPopover: Component<RLPopoverProps> = (props) => {
  const [placedAs, setPlacedAs] = createSignal<PopoverPlacement | undefined>(undefined);
  const [shift, setShift] = createSignal(0);

  const { Tag, classes, rest, slots, children, theme } = RLPopoverTheme.setup(props, {
    omit: OMIT_KEYS,
    slots: ["triggerSlot"] as const,
    variants: () => ({ placement: placedAs() ?? props.placement }),
  });

  const [isOpen, setOpen] = createControllable(() => props.open, false, props.onUpdateOpen);
  const [isHovered, setIsHovered] = createSignal(false);

  const mode = () => props.mode ?? "both";
  const isVisible = () => isOpen() || isHovered();

  let containerRef: HTMLElement | undefined;
  let contentRef: HTMLElement | undefined;

  // Fit the panel to the window: a bottom panel flips to the top and a right panel to the left when
  // there is no room, and a panel is nudged along the other axis so it stays inside the window.
  const place = () => {
    const panel = contentRef;
    if (!containerRef || !panel) return;
    const base: PopoverPlacement = props.placement ?? "bottom";
    const trigger = containerRef.getBoundingClientRect();
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let next: PopoverPlacement = base;
    if (
      base === "bottom" &&
      trigger.bottom + GAP + height > vh &&
      trigger.top - GAP - height >= 0
    ) {
      next = "top";
    } else if (
      base === "top" &&
      trigger.top - GAP - height < 0 &&
      trigger.bottom + GAP + height <= vh
    ) {
      next = "bottom";
    } else if (
      base === "right" &&
      trigger.right + GAP + width > vw &&
      trigger.left - GAP - width >= 0
    ) {
      next = "left";
    } else if (
      base === "left" &&
      trigger.left - GAP - width < 0 &&
      trigger.right + GAP + width <= vw
    ) {
      next = "right";
    }
    setPlacedAs(next);

    let offset = 0;
    if (next === "top" || next === "bottom") {
      const left = trigger.left + trigger.width / 2 - width / 2;
      if (left < 0) offset = -left;
      else if (left + width > vw) offset = vw - (left + width);
    } else {
      const top = trigger.top + trigger.height / 2 - height / 2;
      if (top < 0) offset = -top;
      else if (top + height > vh) offset = vh - (top + height);
    }
    setShift(offset);
  };

  createEffect(isVisible, (visible) => {
    if (!visible) {
      setPlacedAs(undefined);
      setShift(0);
      return;
    }
    requestAnimationFrame(place);
  });

  // The panel's width and placement shift are CSS variables, read by the content theme.
  const shiftPx = () => (shift() !== 0 ? `${shift()}px` : "");
  const isVertical = () => {
    const vertical = placedAs() ?? props.placement ?? "bottom";
    return vertical === "top" || vertical === "bottom";
  };

  onSettled(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (isOpen() && containerRef && !containerRef.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  });

  return (
    <Tag
      ref={(el: HTMLElement) => (containerRef = el)}
      data-slot="root"
      data-theme={theme()}
      data-placement={placedAs() ?? props.placement}
      data-mode={mode()}
      class={classes().root}
      {...rest}
    >
      <div
        class={classes().trigger}
        data-slot="trigger"
        onClick={(e) => {
          e.stopPropagation();
          if (mode() === "click" || mode() === "both") setOpen(!isOpen());
        }}
        onMouseEnter={() => {
          if (mode() === "hover" || mode() === "both") setIsHovered(true);
        }}
        onMouseLeave={() => {
          if (mode() === "hover" || mode() === "both") setIsHovered(false);
        }}
      >
        <Show when={slots.triggerSlot()}>{renderSlot(slots.triggerSlot())}</Show>
        <Show when={!slots.triggerSlot() ? props.triggerLabel : undefined}>
          {(label) => <RLButton label={label()} />}
        </Show>
      </div>

      <Show when={isVisible()}>
        <div
          ref={(el: HTMLElement) => (contentRef = el)}
          class={classes().content}
          data-slot="content"
          data-state="open"
          style={{
            "--rl-panel-width": props.panelWidth ? `${props.panelWidth}px` : "",
            "--rl-shift-x": isVertical() ? shiftPx() : "",
            "--rl-shift-y": isVertical() ? "" : shiftPx(),
          }}
        >
          {children()}
        </div>
      </Show>
    </Tag>
  );
};
