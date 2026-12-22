import type { FetchedSearchResult, RLSearchProps } from "./search.types";
import { RLSearchTheme } from "../../themes.generated";
import { createMemo, createSignal, For, onSettled, Show, type Component } from "solid-js";
import { Portal } from "@solidjs/web";
import { RLIcon } from "../icon/RLIcon";
import { RLInput } from "../input/RLInput";
import { RLKbd } from "../kbd/RLKbd";
import { RLButton } from "../button/RLButton";
import { RLLink } from "../link/RLLink";
import { defineShortcuts } from "../../shortcuts";
import { uiNodes, uiT } from "../../locale";
import { createControllable } from "../../controllable";
import { renderSlot } from "../../slot";

export const RLSearch: Component<RLSearchProps> = (props) => {
  const [open, setOpen] = createControllable<boolean>(
    () => props.open,
    false,
    (next) => props.onUpdateOpen?.(next),
  );

  const {
    Tag,
    classes,
    rest,
    children,
    id: modalId,
    slots,
    theme,
  } = RLSearchTheme.setup(props, {
    omit: [
      "id",
      "endpoint",
      "placeholder",
      "messages",
      "open",
      "onUpdateOpen",
      "query",
      "onUpdateQuery",
      "results",
      "onSelect",
    ] as const,
    slots: ["triggerSlot", "emptySlot"] as const,
  });

  const endpoint = () => props.endpoint ?? "/api/search";
  const searchPlaceholder = () =>
    props.messages?.searchPlaceholder || props.placeholder || uiT("search.placeholder");
  const noResultsLabel = () => props.messages?.noResultsLabel || uiT("search.no-results");
  const footerBackendHint = () => props.messages?.footerBackendHint || uiT("search.site-search");

  const triggerContent = createMemo(() => slots.triggerSlot() ?? children());
  const inputUi = createMemo(() => ({
    root: classes().inputRoot,
    input: classes().input,
  }));

  // The field text. Controlled by `query` when the caller sets it; otherwise it is kept here. Each edit fires `onUpdateQuery`.
  const [ownQuery, setOwnQuery] = createSignal("");
  const query = () => props.query ?? ownQuery();
  const setQuery = (next: string) => {
    setOwnQuery(next);
    props.onUpdateQuery?.(next);
  };
  // Results fetched from `endpoint`. A host that passes `results` supplies them itself, and nothing is fetched.
  const [fetched, setFetched] = createSignal<FetchedSearchResult[]>([]);
  const shownResults = (): FetchedSearchResult[] => props.results ?? fetched();
  const [hasSearched, setHasSearched] = createSignal(false);
  // A search has run for the query. With host results, that is any non-empty query.
  const searched = () => (props.results !== undefined ? query().trim() !== "" : hasSearched());
  const [loading, setLoading] = createSignal(false);

  let inputRef: HTMLInputElement | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const openModal = () => {
    setOpen(true);
    document.body.style.overflow = "hidden";
    setTimeout(() => {
      inputRef?.focus();
      inputRef?.select();
    }, 50);
  };

  const closeModal = () => {
    setOpen(false);
    document.body.style.overflow = "";
    // The dialog's close clears the field, as on native. A controlled field is told, so its owner sees the reset.
    setOwnQuery("");
    if (props.query !== undefined) props.onUpdateQuery?.("");
    setFetched([]);
    setHasSearched(false);
    clearTimeout(debounceTimer);
  };

  const toggleModal = () => {
    if (open()) {
      closeModal();
    } else {
      openModal();
    }
  };

  onSettled(() => {
    const searchShortcutCleanup = defineShortcuts({
      meta_k: {
        handler: () => toggleModal(),
        label: uiT("search.label"),
        description: uiT("search.shortcut-open"),
        category: "navigation",
        order: 0,
      },
      "/": {
        handler: () => {
          if (!open()) openModal();
        },
        label: uiT("search.shortcut-quick"),
        description: uiT("search.shortcut-quick-description"),
        category: "navigation",
        order: 1,
      },
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open()) {
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      clearTimeout(debounceTimer);
      searchShortcutCleanup();
    };
  });

  const handleInput = (val: string) => {
    setQuery(val);
    clearTimeout(debounceTimer);

    const trimmed = val.trim();
    if (!trimmed) {
      setFetched([]);
      setHasSearched(false);
      setLoading(false);
      return;
    }

    // A host that supplies `results` answers the query itself, through onUpdateQuery.
    if (props.results !== undefined) return;

    setLoading(true);
    debounceTimer = setTimeout(async () => {
      try {
        const res = await fetch(`${endpoint()}?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) throw new Error(`HTTP status ${res.status}`);
        const data = await res.json();
        // The endpoint answers { title, url, sourceType, snippet } items; they map onto the SearchResult fields.
        const items = Array.isArray(data) ? data : [];
        setFetched(
          items.map((item) => ({
            label: item.title ?? "",
            href: item.url ?? "",
            description: item.snippet ?? "",
            icon: "",
            sourceType: item.sourceType ?? "",
          })),
        );
        setHasSearched(true);
      } catch (err) {
        console.error("[RLSearch] Search query failed:", err);
        setFetched([]);
        setHasSearched(true);
      } finally {
        setLoading(false);
      }
    }, 200);
  };

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} {...rest}>
      <Show
        when={triggerContent()}
        fallback={
          <RLButton
            variant="ghost"
            color="neutral"
            shape="square"
            leadingIcon="search"
            aria-label={uiT("search.label")}
            onClick={toggleModal}
          />
        }
      >
        <div class={classes().trigger} data-slot="trigger" onClick={toggleModal}>
          {renderSlot(triggerContent())}
        </div>
      </Show>

      <Show when={open()}>
        <Portal>
          <div
            class={classes().modal}
            data-slot="modal"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div
              id={modalId()}
              class={classes().dialog}
              data-slot="dialog"
              role="dialog"
              aria-modal="true"
              aria-label={uiT("search.label")}
            >
              <div class={classes().header} data-slot="header">
                <RLInput
                  ref={(el) => {
                    inputRef = el;
                  }}
                  variant="ghost"
                  type="text"
                  value={query()}
                  placeholder={searchPlaceholder()}
                  autocomplete="off"
                  onInput={(e) => handleInput(e.currentTarget.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation();
                      closeModal();
                    }
                  }}
                  leadingSlot={<RLIcon name="search" class={classes().headerIcon} />}
                  trailingSlot={
                    <div class={classes().inputActions}>
                      <Show when={loading()}>
                        <RLIcon name="loader-circle" class={classes().loadingIcon} />
                      </Show>
                      <RLKbd size="sm">{uiT("search.esc")}</RLKbd>
                      <RLButton
                        variant="ghost"
                        color="neutral"
                        shape="square"
                        size="sm"
                        leadingIcon="x"
                        aria-label={uiT("search.close")}
                        onClick={closeModal}
                      />
                    </div>
                  }
                  ui={inputUi()}
                />
              </div>

              <div class={classes().results} data-slot="results">
                <For each={shownResults()}>
                  {(item) => (
                    <RLLink
                      href={item.href || "#"}
                      class={classes().resultItem}
                      noExternalIcon
                      onClick={() => {
                        props.onSelect?.(item);
                        closeModal();
                      }}
                    >
                      <div class={classes().resultHeader}>
                        <span class={classes().resultTitle}>
                          <Show when={item.icon}>
                            {(icon) => <RLIcon name={icon()} class={classes().headerIcon} />}
                          </Show>
                          {item.label || uiT("search.untitled")}
                        </span>
                        <Show when={item.sourceType}>
                          {(sourceType) => (
                            <span class={classes().resultBadge}>{sourceType()}</span>
                          )}
                        </Show>
                      </div>
                      <Show when={item.description}>
                        {(description) => <p class={classes().resultSnippet}>{description()}</p>}
                      </Show>
                    </RLLink>
                  )}
                </For>
              </div>

              <Show when={searched() && shownResults().length === 0 && !loading()}>
                <div class={classes().empty} data-slot="empty">
                  <Show when={slots.emptySlot()} fallback={noResultsLabel()}>
                    {renderSlot(slots.emptySlot())}
                  </Show>
                </div>
              </Show>

              <div class={classes().footer} data-slot="footer">
                <span class={classes().footerKeys}>
                  {uiNodes("search.press-to-close", {
                    escape: <RLKbd size="sm">{uiT("search.esc")}</RLKbd>,
                  })}
                </span>
                <span>{footerBackendHint()}</span>
              </div>
            </div>
          </div>
        </Portal>
      </Show>
    </Tag>
  );
};
