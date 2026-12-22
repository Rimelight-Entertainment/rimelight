import type { Component } from "solid-js";
import type { RLToasterProps } from "./toaster.types";
import { RLToasterTheme } from "../../themes.generated";
import { For, onCleanup, onSettled } from "solid-js";
import { toasts, removeToast, addToast, type ToastItem } from "../toast/store";
import { RLToast } from "../toast/RLToast";
import { uiT } from "../../locale";

export const RLToaster: Component<RLToasterProps> = (props) => {
  const { Tag, classes, rest, theme } = RLToasterTheme.setup(props, {
    omit: ["toasts", "ariaLabel", "onDismiss", "onAction"] as const,
  });

  // The toasts shown: the `toasts` prop when given, otherwise the shared store.
  const items = () => props.toasts ?? toasts;
  let rootRef: HTMLElement | undefined;

  // F6 moves focus to the newest toast: its action button, or else its close control.
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "F6" || !rootRef) return;
    const all = rootRef.querySelectorAll<HTMLElement>(':scope > [data-slot="root"]');
    const newest = all[all.length - 1];
    if (!newest) return;
    event.preventDefault();
    const target =
      newest.querySelector<HTMLElement>('[data-slot="action"]') ??
      newest.querySelector<HTMLElement>("button");
    target?.focus();
  };

  onSettled(() => {
    document.addEventListener("keydown", handleKeyDown);
    onCleanup(() => document.removeEventListener("keydown", handleKeyDown));

    const stored = sessionStorage.getItem("pending_toast");
    if (stored) {
      sessionStorage.removeItem("pending_toast");
      try {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.title) {
          addToast(parsed);
        }
      } catch {}
    }

    const url = new URL(window.location.href);
    let toastTitle = url.searchParams.get("toast_title");
    const toastDesc = url.searchParams.get("toast_desc") ?? undefined;
    const toastColor = (url.searchParams.get("toast_color") || "success") as ToastItem["color"];

    if (!toastTitle) {
      if (url.searchParams.has("signed_in")) {
        toastTitle = uiT("toaster.signed-in");
      } else if (url.searchParams.has("new")) {
        toastTitle = uiT("toaster.account-created");
      }
    }

    if (toastTitle) {
      url.searchParams.delete("toast_title");
      url.searchParams.delete("toast_desc");
      url.searchParams.delete("toast_color");
      url.searchParams.delete("signed_in");
      url.searchParams.delete("new");
      const cleanUrl = url.pathname + (url.search ? url.search : "");
      window.history.replaceState({}, "", cleanUrl);

      const payload: Omit<ToastItem, "id"> = {
        title: toastTitle,
        color: toastColor,
        ...(toastDesc ? { description: toastDesc } : {}),
      };
      addToast(payload);
    }
  });

  return (
    <Tag
      ref={(el: HTMLElement) => (rootRef = el)}
      data-slot="root"
      data-theme={theme()}
      class={classes().root}
      aria-live="polite"
      aria-atomic="false"
      aria-label={props.ariaLabel ?? "Notifications"}
      role="status"
      {...rest}
    >
      <For each={items()}>
        {(item) => (
          <RLToast
            title={item.title}
            {...(item.description ? { description: item.description } : {})}
            {...(item.color ? { color: item.color } : {})}
            {...(item.duration ? { duration: item.duration } : {})}
            {...(item.icon ? { icon: item.icon } : {})}
            {...(item.actionLabel ? { actionLabel: item.actionLabel } : {})}
            {...(item.ariaLabel ? { ariaLabel: item.ariaLabel } : {})}
            onAction={() => props.onAction?.(item.id)}
            onDismiss={() => {
              removeToast(item.id);
              props.onDismiss?.(item.id);
            }}
          />
        )}
      </For>
    </Tag>
  );
};
