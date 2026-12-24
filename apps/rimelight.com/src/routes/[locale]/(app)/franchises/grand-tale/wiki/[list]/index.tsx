import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { useParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t, getCurrentLocale } from "@rimelight/i18n";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import { wiki, wikiImage, type WikiList, wikiUrl } from "#content/wiki";

/** Every page of one type. */
export const WikiListPage: Component = () => {
  const params = useParams<{ list: string }>();
  const [filter, setFilter] = createSignal("");
  const list = createMemo<WikiList | null | undefined>(
    async () => wiki.list(params.list, getCurrentLocale()),
    { loadingValue: undefined },
  );
  const rows = () => {
    const wanted = filter().trim().toLowerCase();
    return (list()?.records ?? []).filter((row) => row.name.toLowerCase().includes(wanted));
  };
  useHead(() =>
    createPageHead({
      title: list()?.plural ?? t("page.wiki.title"),
      description: t("page.wiki.description"),
      noindex: list() === null,
    }),
  );

  return (
    <Show
      when={list()}
      fallback={
        <p class="py-12 text-muted">
          {list() === null ? t("page.wiki.not-found") : t("page.wiki.loading")}
        </p>
      }
    >
      {(found) => (
        <div class="flex flex-col gap-6">
          <h1 class="text-4xl font-extrabold text-highlighted">{found().plural}</h1>
          <RLInput
            type="search"
            aria-label={t("page.wiki.filter")}
            placeholder={t("page.wiki.filter")}
            value={filter()}
            onInput={(event) => setFilter(event.currentTarget.value)}
            class="max-w-sm"
          />
          <ul class="divide-y divide-default rounded-2xl border border-default">
            <For each={rows()}>
              {(row) => (
                <li>
                  <a
                    href={wikiUrl(row.address)}
                    class="flex items-center gap-4 p-4 transition-colors hover:bg-elevated/50"
                  >
                    <Show when={row.image}>
                      {(image) => (
                        <img
                          src={wikiImage(image())}
                          alt=""
                          loading="lazy"
                          class="size-10 rounded-lg object-cover"
                        />
                      )}
                    </Show>
                    <span class="min-w-0">
                      <span class="font-bold text-highlighted">{row.name}</span>
                      <Show when={row.retired}>
                        <span class="ml-2 text-xs text-warning-500">{t("page.wiki.retired")}</span>
                      </Show>
                      <span class="block truncate text-sm text-muted">{row.intro}</span>
                    </span>
                  </a>
                </li>
              )}
            </For>
          </ul>
          <Show when={rows().length === 0}>
            <p class="text-muted">{t("page.wiki.no-results")}</p>
          </Show>
        </div>
      )}
    </Show>
  );
};

export default WikiListPage;
