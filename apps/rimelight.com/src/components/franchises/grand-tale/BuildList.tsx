import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { useSearchParams } from "@solidjs/router";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import {
  type BuildRow,
  createGame,
  createMe,
  type Kind,
  listBuilds,
  playUrl,
} from "#content/builds";
import { byCost } from "#content/decks";
import { BuildCard, PANEL, Pick, tagOptions, TALES, topicOptions } from "./play";

type Asked = { q?: string; hero?: string; tag?: string; tale?: string; sort?: string };

/** The decks or guides that everyone can see. What is asked for is in the address, so a list can be shared too. */
export const BuildList: Component<{ kind: Kind }> = (props) => {
  const [asked, setAsked] = useSearchParams<Asked>();
  const [me] = createMe();
  const player = createMemo(() => !!me());
  const game = createGame();
  const [pages, setPages] = createSignal(1);
  const [words, setWords] = createSignal(asked.q ?? "");
  const guides = () => props.kind === "guide";
  const ask = (change: Asked): void => {
    setPages(1);
    setAsked(change);
  };
  const found = createMemo<{ builds: BuildRow[]; more: boolean } | null | undefined>(
    async () => {
      // Again for a player, without the authors they blocked.
      player();
      const { q, hero, tag, tale, sort } = asked;
      return listBuilds({ kind: props.kind, q, hero, tag, tale, sort }, pages());
    },
    { loadingValue: undefined },
  );
  const heroes = () =>
    [...(game()?.cards.values() ?? [])]
      .filter((card) => card.kind === "hero" && !card.retired)
      .sort(byCost)
      .map((card) => ({ value: card.id, label: card.name }));
  const sorts = () => [
    { value: "votes", label: t("page.play.most-votes") },
    { value: "followers", label: t("page.play.most-followers") },
  ];
  const find = () => (guides() ? t("page.play.find-guide") : t("page.play.find-deck"));
  const make = () => (guides() ? t("page.play.write-guide") : t("page.play.make-deck"));

  return (
    <div class="flex flex-col gap-6">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex flex-col gap-2">
          <h1 class="text-4xl font-extrabold text-highlighted">
            {guides() ? t("page.play.guides") : t("page.play.decks")}
          </h1>
          <p class="text-default">
            {guides() ? t("page.play.guides-about") : t("page.play.decks-about")}
          </p>
        </div>
        <RLButton
          leadingIcon="i-lucide-plus"
          label={make()}
          href={playUrl(guides() ? "guides/edit" : "decks/edit")}
        />
      </header>
      <form
        role="search"
        class="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          ask({ q: words().trim() });
        }}
      >
        <RLInput
          type="search"
          name="q"
          leadingIcon="i-lucide-search"
          aria-label={find()}
          placeholder={find()}
          value={words()}
          onInput={(event) => setWords(event.currentTarget.value)}
          class="min-w-56 flex-1"
        />
        <RLButton
          type="submit"
          variant="outline"
          class="self-stretch"
          label={t("page.play.find")}
        />
        <Show
          when={guides()}
          fallback={
            <Pick
              label={t("page.play.hero")}
              any={t("page.play.any-hero")}
              options={heroes()}
              value={asked.hero ?? ""}
              onPick={(hero) => ask({ hero })}
            />
          }
        >
          <Pick
            label={t("page.play.editor.tale")}
            any={t("page.play.any-tale")}
            options={TALES}
            value={asked.tale ?? ""}
            onPick={(tale) => ask({ tale })}
          />
        </Show>
        <Pick
          label={guides() ? t("page.play.editor.topic") : t("page.play.editor.good-for")}
          any={guides() ? t("page.play.any-topic") : t("page.play.any-tag")}
          options={guides() ? topicOptions() : tagOptions()}
          value={asked.tag ?? ""}
          onPick={(tag) => ask({ tag })}
        />
        <Pick
          label={t("page.play.order")}
          any={t("page.play.newest")}
          options={sorts()}
          value={asked.sort ?? ""}
          onPick={(sort) => ask({ sort })}
        />
      </form>
      <Show
        when={found()}
        fallback={
          <p class="py-12 text-muted">
            {found() === null ? t("page.play.failed") : t("page.play.loading")}
          </p>
        }
      >
        {(now) => (
          <div class="flex flex-col gap-3">
            <For each={now().builds}>{(build) => <BuildCard build={build} game={game()} />}</For>
            <Show when={now().builds.length === 0}>
              <div class={PANEL}>
                <p class="font-bold text-highlighted">
                  {guides() ? t("page.play.no-guides") : t("page.play.no-decks")}
                </p>
                <p class="text-muted">{t("page.play.be-first")}</p>
              </div>
            </Show>
            <Show when={now().more}>
              <RLButton
                variant="outline"
                class="self-center"
                label={t("page.play.more")}
                onClick={() => setPages((count) => count + 1)}
              />
            </Show>
          </div>
        )}
      </Show>
    </div>
  );
};
