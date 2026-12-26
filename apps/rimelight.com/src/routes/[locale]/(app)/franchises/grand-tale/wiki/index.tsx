import { type Component, createMemo, For, Show } from "solid-js";
import { useSearchParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t, getCurrentLocale } from "@rimelight/i18n";
import { RLDate } from "@rimelight/ui/components/date/RLDate.tsx";
import { wiki, type WikiHit, type WikiHome, wikiUrl } from "#content/wiki";

const CARD =
  "block rounded-2xl border border-default bg-elevated/50 p-5 transition-colors hover:border-primary-500/50";

/** The wiki's first page: what there is, or what a search found. */
export const WikiIndexPage: Component = () => {
  const [search] = useSearchParams<{ q?: string }>();
  const query = () => search.q?.trim() ?? "";
  // Undefined until the answer is there, and null when the wiki is closed.
  const home = createMemo<WikiHome | null | undefined>(async () => wiki.home(getCurrentLocale()), {
    loadingValue: undefined,
  });
  const hits = createMemo<WikiHit[] | undefined>(
    async () => (query() === "" ? [] : wiki.search(query(), getCurrentLocale())),
    { loadingValue: undefined },
  );
  useHead(() =>
    createPageHead({
      title: t("page.wiki.title"),
      description: t("page.wiki.description"),
      noindex: query() !== "",
    }),
  );

  return (
    <div class="flex flex-col gap-8">
      <header class="flex flex-col gap-2">
        <h1 class="text-4xl font-extrabold text-highlighted">{t("page.wiki.title")}</h1>
        <p class="text-lg text-default">{t("page.wiki.description")}</p>
        <Show when={home()}>
          {(open) => (
            <p class="text-sm text-muted">
              {t("page.wiki.version")} {open().version},{" "}
              <RLDate date={new Date(open().date)} locale={getCurrentLocale()} />
            </p>
          )}
        </Show>
      </header>
      <Show when={home() === null}>
        <p class="text-default">{t("page.wiki.closed")}</p>
      </Show>
      <Show
        when={query() !== ""}
        fallback={
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <For each={home()?.types ?? []}>
              {(type) => (
                <a href={wikiUrl(type.address)} class={CARD}>
                  <h2 class="text-lg font-bold text-highlighted">{type.plural}</h2>
                  <p class="text-sm text-muted">{type.count}</p>
                </a>
              )}
            </For>
          </div>
        }
      >
        <section class="flex flex-col gap-4" aria-live="polite">
          <h2 class="text-2xl font-bold text-highlighted">
            {t("page.wiki.results")} “{query()}”
          </h2>
          <Show when={home() && hits()?.length === 0}>
            <p class="text-muted">{t("page.wiki.no-results")}</p>
          </Show>
          <For each={hits() ?? []}>
            {(hit) => (
              <a href={wikiUrl(hit.address)} class={CARD}>
                <h3 class="font-bold text-highlighted">{hit.name}</h3>
                <p class="text-sm text-primary-500">{hit.label}</p>
                <p class="text-sm text-muted line-clamp-2">{hit.intro}</p>
              </a>
            )}
          </For>
        </section>
      </Show>
    </div>
  );
};

export default WikiIndexPage;
