import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { t, getCurrentLocale } from "@rimelight/i18n";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import { wiki, type WikiHome, wikiUrl } from "#content/wiki";

const LINK =
  "flex justify-between text-sm font-medium text-muted hover:text-highlighted transition-colors px-2 py-1.5 rounded-lg hover:bg-elevated";

/** The search box, every type of content, and the pages about the wiki itself. */
export const WikiSidebar: Component = () => {
  const navigate = useNavigate();
  const [query, setQuery] = createSignal("");
  const home = createMemo<WikiHome | null>(async () => wiki.home(getCurrentLocale()), {
    loadingValue: null,
  });

  return (
    <Show when={home()}>
      {(open) => (
        <div class="flex flex-col gap-6 px-4 py-6 bg-elevated/50 rounded-2xl border border-default">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              navigate(`${wikiUrl()}?q=${encodeURIComponent(query())}`);
            }}
          >
            <RLInput
              type="search"
              name="q"
              leadingIcon="search"
              aria-label={t("page.wiki.search")}
              placeholder={t("page.wiki.search")}
              value={query()}
              onInput={(event) => setQuery(event.currentTarget.value)}
              class="w-full"
            />
          </form>
          <nav class="flex flex-col gap-1" aria-label={t("page.wiki.title")}>
            <For each={open().types}>
              {(type) => (
                <a href={wikiUrl(type.address)} class={LINK}>
                  <span>{type.plural}</span>
                  <span class="opacity-60">{type.count}</span>
                </a>
              )}
            </For>
          </nav>
          <nav class="flex flex-col gap-1" aria-label={t("page.wiki.about")}>
            <a href={wikiUrl("changes")} class={LINK}>
              {t("page.wiki.patch-notes")}
            </a>
            <a href={wikiUrl("suggestions")} class={LINK}>
              {t("page.wiki.my-suggestions")}
            </a>
          </nav>
        </div>
      )}
    </Show>
  );
};

export default WikiSidebar;
