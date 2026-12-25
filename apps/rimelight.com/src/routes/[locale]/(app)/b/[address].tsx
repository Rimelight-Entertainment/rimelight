import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { useParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t, getCurrentLocale } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { type SharedBuild, sharedBuild, wikiUrl } from "#content/wiki";

type Row = { name: string; address: string; count: number };

/** The cards by their type, in the order of their names. A card without a page isn't in the game any more. */
function groupsOf(build: SharedBuild): { label: string; rows: Row[] }[] {
  const groups = new Map<string, Row[]>();
  for (const { id, name, address, label } of build.pages) {
    const count = build.cards[id];
    if (count === undefined) continue;
    groups.set(label, [...(groups.get(label) ?? []), { name, address, count }]);
  }
  return [...groups].map(([label, rows]) => ({
    label,
    rows: rows.sort((a, b) => a.name.localeCompare(b.name)),
  }));
}

/** What a link to a shared deck opens. */
export const SharedBuildPage: Component = () => {
  const params = useParams<{ address: string }>();
  const [copied, setCopied] = createSignal(false);
  const build = createMemo<SharedBuild | null | undefined>(
    async () => sharedBuild(params.address, getCurrentLocale()),
    { loadingValue: undefined },
  );
  // Only what everyone can see belongs in a search engine.
  useHead(() =>
    createPageHead({
      title: build()?.name ?? t("page.build.title"),
      noindex: build()?.visibility !== "everyone",
    }),
  );
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  };

  return (
    <div
      class="mx-auto max-w-3xl px-4 py-8"
      style={{ "padding-top": "calc(var(--rl-header-height, 1px) + 2rem)" }}
    >
      <Show
        when={build()}
        fallback={
          <p class="py-12 text-muted">
            {build() === null ? t("page.build.not-found") : t("page.wiki.loading")}
          </p>
        }
      >
        {(now) => (
          <article class="flex flex-col gap-8">
            <header class="flex flex-col gap-2">
              <h1 class="text-4xl font-extrabold text-highlighted">{now().name}</h1>
              <p class="text-muted">
                {`${t("page.build.by")} ${now().author ?? t("page.build.former-player")}`}
              </p>
              <p class="text-sm text-muted">{`${t("page.build.made-for")} ${now().version}`}</p>
            </header>
            <Show when={now().pages.find((page) => page.id === now().hero)}>
              {(hero) => (
                <p class="text-default">
                  {`${t("page.build.hero")}: `}
                  <a href={wikiUrl(hero().address)} class="text-primary-500 hover:underline">
                    {hero().name}
                  </a>
                </p>
              )}
            </Show>
            <For each={groupsOf(now())}>
              {(group) => (
                <section class="flex flex-col gap-2">
                  <h2 class="text-xl font-bold text-highlighted">{group.label}</h2>
                  <For each={group.rows}>
                    {(row) => (
                      <p class="flex gap-3 text-default">
                        <span class="w-8 text-right text-muted">{`${row.count}×`}</span>
                        <a href={wikiUrl(row.address)} class="hover:underline">
                          {row.name}
                        </a>
                      </p>
                    )}
                  </For>
                </section>
              )}
            </For>
            <Show when={now().notes.trim() !== ""}>
              <section class="flex flex-col gap-2">
                <h2 class="text-xl font-bold text-highlighted">{t("page.build.notes")}</h2>
                <p class="whitespace-pre-line text-default">{now().notes}</p>
              </section>
            </Show>
            <footer class="flex flex-col items-start gap-3 rounded-2xl border border-default bg-elevated/50 p-5">
              <p class="text-default">{t("page.build.open")}</p>
              <RLButton onClick={() => void copy()}>
                {copied() ? t("page.build.copied") : t("page.build.copy")}
              </RLButton>
            </footer>
          </article>
        )}
      </Show>
    </div>
  );
};

export default SharedBuildPage;
