import { type Component, createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import { t } from "@rimelight/i18n";
import { RLIcon } from "@rimelight/ui/components/icon/RLIcon.tsx";
import { type Build, buildUrl, pictureUrl, readBuild } from "#content/builds";
import { type GuideBlock, type Inline, inlineOf } from "#content/guides";
import { wikiUrl } from "#content/wiki";
import { PANEL } from "./play";

/** What a guide mentions, by its id. */
export type Names = (id: string) => { name: string; address: string } | undefined;

const Pieces: Component<{ pieces: Inline[]; names: Names }> = (props) => (
  <For each={props.pieces}>
    {(piece) => {
      if (typeof piece === "string") return <>{piece}</>;
      if ("mention" in piece) {
        return (
          <Show when={props.names(piece.mention)} fallback={<>…</>}>
            {(page) => (
              <a href={wikiUrl(page().address)} class="text-primary-500 hover:underline">
                {page().name}
              </a>
            )}
          </Show>
        );
      }
      const inside = <Pieces pieces={piece.inside} names={props.names} />;
      return piece.mark === "bold" ? <strong>{inside}</strong> : <em>{inside}</em>;
    }}
  </For>
);
const Words: Component<{ text: string; names: Names }> = (props) => (
  <Pieces pieces={inlineOf(props.text)} names={props.names} />
);

/** YouTube is asked for nothing until the reader wants the video. */
const Video: Component<{ video: string; text: string; names: Names }> = (props) => {
  const [playing, setPlaying] = createSignal(false);
  return (
    <figure class="flex flex-col gap-2">
      <Show
        when={playing()}
        fallback={
          <button
            type="button"
            onClick={() => setPlaying(true)}
            class="flex aspect-video w-full items-center justify-center gap-3 rounded-2xl border border-default bg-elevated text-highlighted transition-colors hover:border-primary-500/50"
          >
            <RLIcon name="i-lucide-play" />
            {t("page.play.play-video")}
          </button>
        }
      >
        <iframe
          class="aspect-video w-full rounded-2xl"
          src={`https://www.youtube-nocookie.com/embed/${props.video}?autoplay=1`}
          title={props.text || t("page.play.editor.video")}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerpolicy="strict-origin-when-cross-origin"
          // The website only embeds pages that ask to be, and YouTube doesn't, unless it is loaded without the reader's cookies.
          credentialless
        />
      </Show>
      <figcaption class="flex flex-wrap items-center gap-x-4 text-sm text-muted">
        <Words text={props.text} names={props.names} />
        {/* For the browsers that can't play it here. */}
        <a
          href={`https://www.youtube.com/watch?v=${props.video}`}
          target="_blank"
          rel="noopener"
          class="flex items-center text-primary-500 hover:underline"
        >
          {t("page.play.watch-video")}
        </a>
      </figcaption>
    </figure>
  );
};

const SharedDeck: Component<{ address: string }> = (props) => {
  const deck = createMemo<Build | null | undefined>(async () => readBuild(props.address), {
    loadingValue: undefined,
  });
  return (
    <Show
      when={deck()}
      fallback={
        <p class={`${PANEL} text-muted`}>
          {deck() === null ? t("page.play.gone-deck") : t("page.play.loading")}
        </p>
      }
    >
      {(now) => (
        <a href={buildUrl(now().address)} class={`${PANEL} block hover:border-primary-500/50`}>
          <span class="block text-lg font-bold text-highlighted">{now().name}</span>
          <span class="text-sm text-muted">
            {t("page.play.by", { name: now().author ?? t("page.play.former-player") })}
          </span>
        </a>
      )}
    </Show>
  );
};

/** The body of a guide. */
export const GuideView: Component<{
  blocks: GuideBlock[];
  names: Names;
  /** Where a picture is, for the ones that aren't shared yet. */
  picture?: (hash: string) => string | undefined;
}> = (props) => (
  <div class="flex max-w-3xl flex-col gap-5 text-default">
    <For each={props.blocks}>
      {(block) => (
        <Switch>
          <Match when={block.type === "heading" && block}>
            {(heading) => (
              <h2 class="mt-3 text-2xl font-bold text-highlighted">
                <Words text={heading().text} names={props.names} />
              </h2>
            )}
          </Match>
          <Match when={block.type === "text" && block}>
            {(text) => (
              <p class="whitespace-pre-line leading-relaxed">
                <Words text={text().text} names={props.names} />
              </p>
            )}
          </Match>
          <Match when={block.type === "list" && block}>
            {(list) => {
              const items = (
                <For each={list().items}>
                  {(item) => (
                    <li>
                      <Words text={item} names={props.names} />
                    </li>
                  )}
                </For>
              );
              return list().numbered ? (
                <ol class="flex list-decimal flex-col gap-1 pl-6">{items}</ol>
              ) : (
                <ul class="flex list-disc flex-col gap-1 pl-6">{items}</ul>
              );
            }}
          </Match>
          <Match when={block.type === "picture" && block}>
            {(picture) => (
              <figure class="flex flex-col gap-2">
                <img
                  src={props.picture?.(picture().picture) ?? pictureUrl(picture().picture)}
                  alt={picture().text}
                  loading="lazy"
                  class="max-h-[40rem] max-w-full self-start rounded-2xl border border-default"
                />
                <Show when={picture().text}>
                  <figcaption class="text-sm text-muted">
                    <Words text={picture().text} names={props.names} />
                  </figcaption>
                </Show>
              </figure>
            )}
          </Match>
          <Match when={block.type === "video" && block}>
            {(video) => <Video video={video().video} text={video().text} names={props.names} />}
          </Match>
          <Match when={block.type === "deck" && block}>
            {(deck) => <SharedDeck address={deck().address} />}
          </Match>
        </Switch>
      )}
    </For>
  </div>
);
