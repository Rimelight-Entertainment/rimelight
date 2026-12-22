import type { Component } from "solid-js";
import { createEffect, For, Show } from "solid-js";
import type { TabStripProps } from "./tab-strip.types";
import { RLTabStripTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { uiT } from "../../locale";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = [
  "tabs",
  "active",
  "pinnedCount",
  "dropMark",
  "stripHeight",
  "stripBackground",
  "accentUnderline",
  "accessibleName",
  "focusIndex",
  "refocus",
  "refocusTick",
  "onActivated",
  "onClosed",
  "onDragMoved",
  "onDragDropped",
  "onContextRequested",
  "onLeaveRequested",
  "onFocusChanged",
  "onTipChanged",
] as const;

// Pixels the pointer travels before a press on a tab becomes a drag.
const DRAG_THRESHOLD = 4;

/**
 * Browser-style open tabs. The first `pinnedCount` tabs are pinned: they draw `shortLabel` and no
 * close control. Drag, drop and context gestures are reported as events; the owner moves the tabs
 * and sets `dropMark`.
 */
export const RLTabStrip: Component<TabStripProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLTabStripTheme.setup(props, { omit: OMIT_KEYS });

  const isPinned = (index: number) => index < (props.pinnedCount ?? 0);
  const tabId = (index: number) => `rl-tab-${index}`;
  let rootRef: HTMLElement | undefined;

  // The owner asks for the roving-focus tab to take focus again, for example after a menu closes.
  // `prev` is unset on the first run, so mounting does not move the focus.
  createEffect(
    () => props.refocusTick ?? 0,
    (tick, prev) => {
      if (prev === undefined || tick === prev || !props.refocus || !rootRef) return;
      rootRef.querySelector<HTMLElement>(`[data-tab-index="${props.focusIndex ?? 0}"]`)?.focus();
    },
  );

  let press: { index: number; x: number; y: number; dragging: boolean } | null = null;

  const focusTab = (index: number) => {
    const count = props.tabs?.length ?? 0;
    if (count === 0) return;
    const next = (index + count) % count;
    rootRef?.querySelector<HTMLElement>(`[data-tab-index="${next}"]`)?.focus();
    props.onFocusChanged?.(true, next);
  };

  const onTabKeyDown = (index: number, e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      focusTab(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusTab(index - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusTab(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusTab((props.tabs?.length ?? 1) - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      props.onActivated?.(index);
    }
  };

  return (
    <Tag
      ref={(el: HTMLElement) => (rootRef = el)}
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="tablist"
      aria-label={props.accessibleName || uiT("tabs.label")}
      aria-orientation="horizontal"
      style={{
        "--rl-strip-height": props.stripHeight ? `${props.stripHeight}px` : "",
        "--rl-strip-background": props.stripBackground ?? "",
      }}
      onPointerLeave={() => props.onLeaveRequested?.()}
      {...rest}
    >
      <For each={props.tabs ?? []}>
        {(tab, index) => {
          const active = () => (props.active ?? 0) === index();
          const pinned = () => isPinned(index());
          const title = () => tab.label ?? "";
          return (
            <>
              <Show when={props.dropMark === index()}>
                <span class={classes()["drop-mark"]} data-slot="drop-mark" aria-hidden="true" />
              </Show>
              <div
                id={tabId(index())}
                role="tab"
                tabindex={(props.focusIndex ?? 0) === index() ? 0 : -1}
                data-tab-index={index()}
                data-slot="tab"
                data-active={active() ? "" : undefined}
                data-pinned={pinned() ? "" : undefined}
                aria-selected={active() ? "true" : "false"}
                aria-label={title()}
                title={pinned() ? title() : undefined}
                class={[classes().tab, pinned() ? classes().pinnedTab : undefined]}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  press = { index: index(), x: e.clientX, y: e.clientY, dragging: false };
                  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!press || press.index !== index()) return;
                  const moved =
                    Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_THRESHOLD;
                  if (!press.dragging && moved) press.dragging = true;
                  if (press.dragging) props.onDragMoved?.(index(), e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (!press || press.index !== index()) return;
                  const wasDragging = press.dragging;
                  press = null;
                  if (wasDragging) props.onDragDropped?.(index(), e.clientX, e.clientY);
                  else props.onActivated?.(index());
                }}
                onPointerCancel={() => {
                  press = null;
                }}
                onPointerEnter={(e) => {
                  if (pinned()) {
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    props.onTipChanged?.(
                      true,
                      title(),
                      rect.left,
                      rect.bottom,
                      rect.width,
                      rect.height,
                    );
                  }
                }}
                onPointerLeave={() => {
                  if (pinned()) props.onTipChanged?.(false, "", 0, 0, 0, 0);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  props.onContextRequested?.(index(), e.clientX, e.clientY);
                }}
                onKeyDown={(e) => onTabKeyDown(index(), e)}
                onFocus={() => props.onFocusChanged?.(true, index())}
                onBlur={() => props.onFocusChanged?.(false, index())}
              >
                <Show when={props.accentUnderline && active()}>
                  <span
                    class={classes()["accent-line"]}
                    data-slot="accent-line"
                    aria-hidden="true"
                  />
                </Show>
                <Show
                  when={pinned()}
                  fallback={
                    <span class={classes().label} data-slot="label">
                      {title()}
                    </span>
                  }
                >
                  <span class={classes().pinned} data-slot="pinned" aria-hidden="true">
                    {tab.shortLabel || title().charAt(0).toUpperCase()}
                  </span>
                </Show>
                <Show when={!pinned()}>
                  <RLButton
                    variant="unstyled"
                    type="button"
                    tabindex={-1}
                    class={classes().close}
                    data-slot="close"
                    aria-label={uiT("tabs.close")}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onClosed?.(index());
                    }}
                  >
                    <RLIcon name="x" data-slot="close-icon" />
                  </RLButton>
                </Show>
              </div>
            </>
          );
        }}
      </For>
      <Show when={props.dropMark === (props.tabs?.length ?? 0)}>
        <span class={classes()["drop-mark"]} data-slot="drop-mark" aria-hidden="true" />
      </Show>
      {children()}
    </Tag>
  );
};
