import { Portal } from "@solidjs/web";
import type { RLShortcutsProps, CategorySection, ShortcutsBackdropEvent } from "./shortcuts.types";
import { RLShortcutsTheme } from "../../themes.generated";
import { getUIConfig } from "../../runtime";
import { createEffect, createMemo, For, onSettled, Show, type Component } from "solid-js";
import {
  activeShortcutsStore,
  defineShortcuts,
  shortcutsModalOpen,
  setShortcutsModalOpen,
  type RegisteredShortcut,
} from "../../shortcuts";
import { createControllable } from "../../controllable";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";
import { RLKbd } from "../kbd/RLKbd";
import { uiNodes, uiT } from "../../locale";

const OMIT_KEYS = ["categories", "open", "defaultOpen", "onOpenChange", "portal"] as const;

export const RLShortcuts: Component<RLShortcutsProps> = (props) => {
  const {
    Tag,
    classes,
    rest,
    theme,
    id: modalId,
  } = RLShortcutsTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  // Resolved once, outside a reactive getter: Portal reads `mount` during the effect phase.
  const portalMount = typeof props.portal === "object" ? props.portal : undefined;

  const [openState, setOpenState] = createControllable(
    () => props.open,
    props.defaultOpen ?? false,
    props.onOpenChange,
  );

  const isOpen = () => openState() || (props.open === undefined && shortcutsModalOpen());

  const setOpen = (next: boolean) => {
    if (props.open === undefined) setShortcutsModalOpen(next);
    setOpenState(next);
  };

  const handleClose = () => setOpen(false);

  const configCategories = (): Record<string, { label: string }> =>
    getUIConfig().shortcuts?.categories || {};

  const resolvedCategories = createMemo<Record<string, string>>(() => {
    const configKeys = Object.keys(configCategories());
    const allKeys = [...new Set([...configKeys, ...Object.keys(props.categories || {})])];
    const resolved: Record<string, string> = {};
    allKeys.forEach((key) => {
      resolved[key] = props.categories?.[key] || configCategories()[key]?.label || key;
    });
    return resolved;
  });

  const categoryOrder = createMemo(() => Object.keys(configCategories()));

  createEffect(
    () => isOpen(),
    (open) => {
      document.body.style.overflow = open ? "hidden" : "";
    },
  );

  onSettled(() => {
    const qShortcutCleanup = defineShortcuts({
      "?": {
        handler: () => setOpen(!isOpen()),
        label: uiT("shortcuts.show-shortcuts"),
        description: uiT("shortcuts.show-shortcuts-description"),
        category: "system",
        order: 0,
      },
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen()) {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      qShortcutCleanup();
      document.body.style.overflow = "";
    };
  });

  const sections = createMemo<CategorySection[]>(() => {
    const list = activeShortcutsStore;
    if (list.length === 0) return [];

    const grouped: Record<string, RegisteredShortcut[]> = {};
    list.forEach((shortcut) => {
      const cat = (shortcut.category || "system").toLowerCase();
      const arr = grouped[cat];
      if (arr) {
        arr.push(shortcut);
      } else {
        grouped[cat] = [shortcut];
      }
    });

    const sortedKeys = Object.keys(grouped).sort((keyA, keyB) => {
      const indexA = categoryOrder().indexOf(keyA);
      const indexB = categoryOrder().indexOf(keyB);

      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;

      const labelA = resolvedCategories()[keyA] || keyA;
      const labelB = resolvedCategories()[keyB] || keyB;
      return labelA.localeCompare(labelB);
    });

    return sortedKeys.map((key) => {
      const group = grouped[key] || [];
      group.sort((a, b) => {
        const orderA = a.order ?? -1;
        const orderB = b.order ?? -1;
        if (orderA !== orderB) return orderB - orderA;
        const labelA = a.label || a.id;
        const labelB = b.label || b.id;
        return labelA.localeCompare(labelB);
      });
      return { key, label: resolvedCategories()[key] || key, items: group };
    });
  });

  const Dialog = (dialogArgs: { theme: RLShortcutsProps["theme"] }) => (
    <Tag
      class={classes().root}
      data-slot="root"
      data-theme={dialogArgs.theme}
      onClick={(e: ShortcutsBackdropEvent) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      {...rest}
    >
      <div
        id={modalId()}
        class={classes().dialog}
        data-slot="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${modalId()}-title`}
      >
        <div class={classes().header} data-slot="header">
          <h3 id={`${modalId()}-title`} class={classes().title} data-slot="title">
            {uiT("shortcuts.title")}
          </h3>
          <RLButton
            type="button"
            class={classes().close}
            aria-label={uiT("shortcuts.close")}
            onClick={handleClose}
            data-slot="close"
          >
            <RLIcon name="x" size="sm" />
          </RLButton>
        </div>

        <div class={classes().body} data-slot="body">
          <Show
            when={activeShortcutsStore.length > 0}
            fallback={
              <div class={classes().empty} data-slot="empty">
                {uiT("shortcuts.empty")}
              </div>
            }
          >
            <For each={sections()}>
              {(section) => (
                <div class={classes().categorySection} data-slot="category-section">
                  <h4 class={classes().categoryTitle} data-slot="category-title">
                    {section.label}
                  </h4>
                  <div class={classes().grid} data-slot="grid">
                    <For each={section.items}>
                      {(shortcut) => (
                        <div class={classes().row} data-slot="row">
                          <div class={classes().info} data-slot="info">
                            <span class={classes().name} data-slot="name">
                              {shortcut.label || shortcut.id}
                            </span>
                            <Show when={shortcut.description}>
                              <span class={classes().desc} data-slot="desc">
                                {shortcut.description}
                              </span>
                            </Show>
                          </div>
                          <div class={classes().keys} data-slot="keys">
                            <For each={shortcut.keys}>
                              {(key) => <RLKbd size="sm">{key}</RLKbd>}
                            </For>
                          </div>
                        </div>
                      )}
                    </For>
                  </div>
                </div>
              )}
            </For>
          </Show>
        </div>

        <div class={classes().footer} data-slot="footer">
          <span class={classes().footerHint} data-slot="footer-hint">
            {uiNodes("shortcuts.press-to-close", {
              question: <RLKbd size="sm">?</RLKbd>,
              escape: <RLKbd size="sm">{uiT("search.esc")}</RLKbd>,
            })}
          </span>
        </div>
      </div>
    </Tag>
  );

  return (
    <Show when={isOpen()}>
      <Show when={props.portal !== false} fallback={<Dialog theme={theme()} />}>
        <Portal {...(portalMount ? { mount: portalMount } : {})}>
          <Dialog theme={theme()} />
        </Portal>
      </Show>
    </Show>
  );
};
