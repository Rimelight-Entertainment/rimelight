import { type Component, createSignal, For, onSettled, Show } from "solid-js";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { getCurrentLocale, t } from "@rimelight/i18n";
import { RLDate } from "@rimelight/ui/components/date/RLDate.tsx";
import { problemText, signInUrl } from "#components/franchises/grand-tale/WikiSuggest";
import { mySuggestions, type WikiSuggestion, wikiUrl } from "#content/wiki";

const statusText = (suggestion: WikiSuggestion): string => {
  switch (suggestion.status) {
    case "in_review":
      return t("page.wiki.status.in-review");
    case "accepted":
      return t("page.wiki.status.accepted");
    case "released":
      return `${t("page.wiki.status.released")} ${suggestion.released_in ?? ""}`;
    case "declined":
      return t("page.wiki.status.declined");
    default:
      return t("page.wiki.status.new");
  }
};

/** What the signed-in player suggested, and what became of it. */
export const WikiSuggestionsPage: Component = () => {
  const [found, setFound] = createSignal<WikiSuggestion[] | string | null>(null);
  onSettled(() => {
    void mySuggestions().then(setFound);
  });
  const list = () => {
    const now = found();
    return Array.isArray(now) ? now : null;
  };
  const problem = () => {
    const now = found();
    return typeof now === "string" ? now : null;
  };
  useHead(() => createPageHead({ title: t("page.wiki.my-suggestions"), noindex: true }));

  return (
    <div class="flex flex-col gap-6">
      <h1 class="text-4xl font-extrabold text-highlighted">{t("page.wiki.my-suggestions")}</h1>
      <Show when={found() === null}>
        <p class="text-muted">{t("page.wiki.loading")}</p>
      </Show>
      <Show when={problem()}>
        {(code) => (
          <p class="text-default" role="alert">
            {code() === "not_found" ? t("page.wiki.closed") : problemText(code())}{" "}
            <Show when={code() === "unauthorized"}>
              <a class="text-primary-500 underline" href={signInUrl()}>
                {t("app.header.actions.sign-in")}
              </a>
            </Show>
          </p>
        )}
      </Show>
      <Show when={list()?.length === 0}>
        <p class="text-muted">{t("page.wiki.no-suggestions")}</p>
      </Show>
      <For each={list() ?? []}>
        {(suggestion) => (
          <div class="flex flex-col gap-1 rounded-2xl border border-default bg-elevated/50 p-5">
            <p class="text-sm text-primary-500">{statusText(suggestion)}</p>
            <Show when={suggestion.address}>
              {(address) => (
                <a href={wikiUrl(address())} class="font-bold text-highlighted hover:underline">
                  {suggestion.name}
                </a>
              )}
            </Show>
            <Show when={suggestion.part}>
              <p class="text-sm text-muted">{suggestion.part}</p>
            </Show>
            <p class="whitespace-pre-line text-default">{suggestion.text}</p>
            <Show when={suggestion.reason}>
              <p class="whitespace-pre-line text-muted">{suggestion.reason}</p>
            </Show>
            <p class="text-xs text-muted">
              <RLDate date={new Date(suggestion.created_at)} locale={getCurrentLocale()} />
            </p>
          </div>
        )}
      </For>
    </div>
  );
};

export default WikiSuggestionsPage;
