import { type Component, createEffect, createMemo, For, Show } from "solid-js";
import { useNavigate, useParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t, getCurrentLocale } from "@rimelight/i18n";
import { RLDate } from "@rimelight/ui/components/date/RLDate.tsx";
import { BlockList } from "#content/BlockRenderer";
import WikiSuggest from "#components/franchises/grand-tale/WikiSuggest";
import { wiki, type WikiAnswer, wikiImage, type WikiWord, wikiUrl } from "#content/wiki";

const Words: Component<{ words: WikiWord[] }> = (props) => (
  <For each={props.words}>
    {(word) => {
      if (typeof word === "string") return <>{word}</>;
      if ("other" in word)
        return <span class="block">{`${t("page.wiki.other")}: ${word.other}`}</span>;
      if (word.to === undefined) return <>{word.text}</>;
      return (
        <a href={wikiUrl(word.to)} class="text-primary-500 hover:underline">
          {word.text}
        </a>
      );
    }}
  </For>
);

/** One thing of the game, as the live release has it. */
export const WikiPageView: Component = () => {
  const params = useParams<{ list: string; page: string }>();
  const navigate = useNavigate();
  const answer = createMemo<WikiAnswer | null | undefined>(
    async () => wiki.page(params.list, params.page, getCurrentLocale()),
    { loadingValue: undefined },
  );
  const found = () => {
    const now = answer();
    return now && "page" in now ? now : null;
  };
  createEffect(answer, (now) => {
    if (now && "moved" in now) navigate(wikiUrl(now.moved), { replace: true });
  });
  useHead(() =>
    createPageHead({
      title: found()?.page.name ?? t("page.wiki.title"),
      description: found()?.page.intro[0] ?? t("page.wiki.description"),
      noindex: answer() === null,
    }),
  );

  return (
    <Show
      when={found()}
      fallback={
        <p class="py-12 text-muted">
          {answer() === null ? t("page.wiki.not-found") : t("page.wiki.loading")}
        </p>
      }
    >
      {(now) => (
        <article class="flex flex-col gap-8" lang={now().page.language}>
          <header class="flex items-start gap-6">
            <Show when={now().page.image}>
              {(image) => (
                <img
                  src={wikiImage(image())}
                  alt=""
                  class="size-24 shrink-0 rounded-2xl border border-default object-cover"
                />
              )}
            </Show>
            <div class="flex flex-col gap-2">
              <a href={wikiUrl(now().page.list)} class="text-sm text-primary-500 hover:underline">
                {now().page.plural}
              </a>
              <h1 class="text-4xl font-extrabold text-highlighted">{now().page.name}</h1>
              <Show when={now().page.code}>
                {(code) => <p class="font-mono text-sm text-muted">#{code()}</p>}
              </Show>
              <For each={now().page.intro}>
                {(text) => <p class="whitespace-pre-line text-lg text-default">{text}</p>}
              </For>
            </div>
          </header>
          <Show when={now().page.retired}>
            <p class="rounded-xl border border-warning-500/40 bg-warning-500/10 p-4 text-warning-500">
              {t("page.wiki.retired-notice")}
            </p>
          </Show>
          <For each={now().page.sections}>
            {(section) => (
              <section class="flex flex-col gap-3">
                <Show when={section.name}>
                  <h2 class="text-xl font-bold text-highlighted">{section.name}</h2>
                </Show>
                <dl class="divide-y divide-default rounded-2xl border border-default">
                  <For each={section.facts}>
                    {([label, words]) => (
                      <div class="grid grid-cols-3 gap-4 px-4 py-3">
                        <dt class="text-muted">{label}</dt>
                        <dd class="col-span-2 whitespace-pre-line text-highlighted">
                          <Words words={words} />
                        </dd>
                      </div>
                    )}
                  </For>
                </dl>
              </section>
            )}
          </For>
          <Show when={now().page.blocks}>
            {(blocks) => (
              <div class="text-default">
                <BlockList blocks={blocks()} locale={now().page.language} />
              </div>
            )}
          </Show>
          <footer class="flex flex-col gap-2 text-sm text-muted">
            <p>
              {t("page.wiki.version")} {now().version}
            </p>
            <Show when={now().history.length > 0}>
              <h2 class="font-bold text-default">{t("page.wiki.changed-in")}</h2>
              <ul class="flex flex-col gap-1">
                <For each={now().history}>
                  {(change) => (
                    <li>
                      <a
                        href={`${wikiUrl(`changes/${change.version}`)}#${now().page.id}`}
                        class="text-primary-500 hover:underline"
                      >
                        {change.version}
                      </a>
                      , <RLDate date={new Date(change.date)} locale={getCurrentLocale()} />
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </footer>
          <WikiSuggest page={now().page} version={now().version} />
        </article>
      )}
    </Show>
  );
};

export default WikiPageView;
