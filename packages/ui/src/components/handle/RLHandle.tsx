import type { Component } from "solid-js";
import type { HandleProps } from "./handle.types";
import { RLHandleTheme } from "../../themes.generated";
import { uiT } from "../../locale";

const OMIT_KEYS = [
  "orientation",
  "disabled",
  "ariaLabel",
  "keyStep",
  "onDragStart",
  "onDrag",
  "onDragEnd",
] as const;

/**
 * A grip that resizes by pointer drag or by the arrow keys. The owner of the layout applies each
 * `onDrag` delta. Orientation `vertical` is a column divider (moves left and right).
 */
export const RLHandle: Component<HandleProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLHandleTheme.setup(props, { omit: OMIT_KEYS });

  const isVertical = () => (props.orientation ?? "vertical") === "vertical";
  const isDisabled = () => Boolean(props.disabled);
  const step = () => props.keyStep ?? 16;
  let lastPos = 0;
  let dragging = false;

  const pos = (e: PointerEvent) => (isVertical() ? e.clientX : e.clientY);

  const onPointerDown = (e: PointerEvent) => {
    if (isDisabled()) return;
    e.preventDefault();
    const target = e.currentTarget as HTMLElement | null;
    try {
      target?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors in synthetic environments
    }
    dragging = true;
    lastPos = pos(e);
    props.onDragStart?.();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const next = pos(e);
    const delta = next - lastPos;
    lastPos = next;
    if (delta !== 0) props.onDrag?.(delta);
  };

  const endDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    const target = e.currentTarget as HTMLElement | null;
    try {
      if (target?.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    props.onDragEnd?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (isDisabled()) return;
    const decrease = isVertical() ? e.key === "ArrowLeft" : e.key === "ArrowUp";
    const increase = isVertical() ? e.key === "ArrowRight" : e.key === "ArrowDown";
    if (!decrease && !increase) return;
    e.preventDefault();
    props.onDragStart?.();
    props.onDrag?.(increase ? step() : -step());
    props.onDragEnd?.();
  };

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="separator"
      aria-orientation={isVertical() ? "vertical" : "horizontal"}
      aria-label={props.ariaLabel || uiT("splitter.resize")}
      aria-disabled={isDisabled() ? "true" : undefined}
      tabindex={isDisabled() ? -1 : 0}
      data-orientation={isVertical() ? "vertical" : "horizontal"}
      data-disabled={isDisabled() ? "" : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      {...rest}
    >
      {children()}
    </Tag>
  );
};
