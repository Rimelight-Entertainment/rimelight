import type { Component } from "solid-js";
import { createEffect, createSignal, Show, untrack } from "solid-js";
import type { ImageViewerProps } from "./image-viewer.types";
import { RLImageViewerTheme } from "../../themes.generated";
import { RLButton } from "../button/RLButton";
import { RLIcon } from "../icon/RLIcon";
import { RLImage } from "../image/RLImage";
import { uiT } from "../../locale";

const OMIT_KEYS = [
  "ariaLabel",
  "images",
  "currentIndex",
  "isOpen",
  "previousLabel",
  "nextLabel",
  "hostWidth",
  "hostHeight",
  "shownIndex",
  "onOpened",
  "onClosed",
  "onIndexChanged",
] as const;

const DEFAULT_PREVIOUS_LABEL = "Previous image";
const DEFAULT_NEXT_LABEL = "Next image";

// Geometry only: the colours and surfaces come from the theme `root` slot.
export const RLImageViewer: Component<ImageViewerProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLImageViewerTheme.setup(props, {
    as: "dialog",
    omit: OMIT_KEYS,
  });

  let dialogRef: HTMLDialogElement | undefined;

  const count = () => props.images?.length ?? 0;

  // Internal state follows the props. The user's moves and closes change it, and the events report them.
  const [index, setIndex] = createSignal(props.currentIndex ?? 0);
  const [open, setOpen] = createSignal(false);

  // The image shown: the index clamped to the list, -1 when the list is empty.
  const shownIndex = () => {
    const n = count();
    return n === 0 ? -1 : Math.max(0, Math.min(index(), n - 1));
  };
  const current = () => {
    const i = shownIndex();
    return i < 0 ? undefined : props.images?.[i];
  };

  const applyOpen = (next: boolean) => {
    if (next === untrack(open)) return;
    setOpen(next);
    if (next) props.onOpened?.();
    else props.onClosed?.();
  };

  const step = (delta: number) => {
    const n = count();
    if (n < 2) return;
    const raw = shownIndex() + delta;
    const next = raw < 0 ? n - 1 : raw >= n ? 0 : raw;
    setIndex(next);
    props.onIndexChanged?.(next);
  };

  createEffect(
    () => props.currentIndex ?? 0,
    (next) => {
      setIndex(next);
    },
  );

  createEffect(
    () => props.isOpen ?? false,
    (want) => {
      untrack(() => applyOpen(want));
    },
  );

  // The native dialog is the layer: it is shown modally over the page and takes focus while open.
  createEffect(
    () => open(),
    (shouldOpen) => {
      const dialog = dialogRef;
      if (!dialog) return;
      if (shouldOpen && !dialog.open) dialog.showModal();
      else if (!shouldOpen && dialog.open) dialog.close();
    },
  );

  // A press on the scrim, outside the picture and the controls, closes the viewer.
  const onBackdropClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (target === event.currentTarget || target?.dataset["slot"] === "stage") applyOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  };

  // The host size is read by the root theme; the fallbacks fill the viewport.
  const hostWidth = () =>
    props.hostWidth && props.hostWidth > 0 ? `${props.hostWidth}px` : "100vw";
  const hostHeight = () =>
    props.hostHeight && props.hostHeight > 0 ? `${props.hostHeight}px` : "100vh";

  return (
    <Tag
      ref={(el: HTMLDialogElement) => (dialogRef = el)}
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      style={{ "--rl-host-width": hostWidth(), "--rl-host-height": hostHeight() }}
      onClose={() => applyOpen(false)}
      onClick={onBackdropClick}
      onKeyDown={onKeyDown}
      {...rest}
    >
      <div data-slot="stage" class={classes().stage}>
        <Show when={current()}>
          {(item) => (
            <>
              <RLImage
                src={item().image}
                alt={item().title ?? ""}
                data-slot="image"
                class={classes().picture}
              />
              <Show when={item().title}>
                {(title) => (
                  <div data-slot="title" class={classes().title}>
                    {title()}
                  </div>
                )}
              </Show>
            </>
          )}
        </Show>

        <RLButton
          type="button"
          variant="ghost"
          color="neutral"
          data-slot="close"
          aria-label={props.ariaLabel || uiT("image-viewer.close")}
          class={classes().close}
          onClick={() => applyOpen(false)}
        >
          <RLIcon name="x" aria-hidden="true" />
        </RLButton>

        <Show when={count() > 1}>
          <RLButton
            type="button"
            variant="ghost"
            color="neutral"
            data-slot="previous"
            aria-label={props.previousLabel ?? DEFAULT_PREVIOUS_LABEL}
            class={classes().previous}
            onClick={() => step(-1)}
          >
            <RLIcon name="chevron-left" aria-hidden="true" />
          </RLButton>
          <RLButton
            type="button"
            variant="ghost"
            color="neutral"
            data-slot="next"
            aria-label={props.nextLabel ?? DEFAULT_NEXT_LABEL}
            class={classes().next}
            onClick={() => step(1)}
          >
            <RLIcon name="chevron-right" aria-hidden="true" />
          </RLButton>
          <div data-slot="counter" class={classes().counter}>
            {`${shownIndex() + 1} of ${count()}`}
          </div>
        </Show>

        {children()}
      </div>
    </Tag>
  );
};
