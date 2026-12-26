import { type Component, createMemo, For, Show } from "solid-js";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t, getCurrentLocale } from "@rimelight/i18n";
import { RLDate } from "@rimelight/ui/components/date/RLDate.tsx";
import { resolveLabel } from "#content/labels";
import { wiki, type WikiRelease, wikiUrl } from "#content/wiki";

/** Every release since the wiki opened. */
export const WikiChangesPage: Component = () => {
  const releases = createMemo<WikiRelease[] | null | undefined>(async () => wiki.releases(), {
    loadingValue: undefined,
  });
  useHead(() =>
    createPageHead({
      title: t("page.wiki.patch-notes"),
      description: t("page.wiki.description"),
      noindex: releases() === null,
    }),
  );

  return (
    <div class="flex flex-col gap-6">
      <h1 class="text-4xl font-extrabold text-highlighted">{t("page.wiki.patch-notes")}</h1>
      <Show when={releases() === null}>
        <p class="text-default">{t("page.wiki.closed")}</p>
      </Show>
      <For each={releases() ?? []}>
        {(release) => (
          <a
            href={wikiUrl(`changes/${release.version}`)}
            class="block rounded-2xl border border-default bg-elevated/50 p-5 transition-colors hover:border-primary-500/50"
          >
            <h2 class="text-lg font-bold text-highlighted">{release.version}</h2>
            <p class="text-sm text-muted">
              <RLDate date={new Date(release.date)} locale={getCurrentLocale()} />
            </p>
            <p class="line-clamp-2 text-default">
              {release.first
                ? t("page.wiki.first-release")
                : resolveLabel(release.text, getCurrentLocale())}
            </p>
          </a>
        )}
      </For>
    </div>
  );
};

export default WikiChangesPage;
