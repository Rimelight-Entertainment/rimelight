import { type Component, createMemo, For, Show } from "solid-js";
import { t } from "@rimelight/i18n";
import {
  CARD_KINDS,
  curveOf,
  type DeckCards,
  type DeckLine,
  goneIn,
  type Library,
  linesOf,
} from "#content/decks";
import { wikiImage, wikiUrl } from "#content/wiki";
import { cardKindLabel } from "./play";

/** How many cards there are of each cost. */
export const ManaCurve: Component<{ lines: DeckLine[] }> = (props) => {
  const curve = createMemo(() => curveOf(props.lines));
  const most = () => Math.max(...curve().map((bar) => bar.count));
  return (
    <Show when={curve().length > 0}>
      <section class="flex flex-col gap-2">
        <h2 class="text-xl font-bold text-highlighted">{t("page.play.curve")}</h2>
        <p class="text-sm text-muted">{t("page.play.curve-about")}</p>
        <ul class="flex max-w-md items-end gap-2">
          <For each={curve()}>
            {(bar) => (
              <li
                class="flex max-w-16 flex-1 flex-col items-center gap-1 text-xs"
                aria-label={t("page.play.curve-row", { cost: bar.cost, count: bar.count })}
              >
                <span class="text-muted">{bar.count}</span>
                <span
                  class="w-full rounded-t bg-primary-500"
                  style={{ height: `${(bar.count / most()) * 5}rem` }}
                />
                <span class="font-bold text-highlighted">{bar.cost}</span>
              </li>
            )}
          </For>
        </ul>
      </section>
    </Show>
  );
};

/** What is in a deck. Until the game's content is there it shows the names that came with the deck. */
export const DeckView: Component<{
  deck: DeckCards;
  pages: { id: string; name: string; address: string }[];
  game: Library | null | undefined;
}> = (props) => {
  const lines = createMemo(() => (props.game ? linesOf(props.deck, props.game) : []));
  const groups = () => {
    if (props.game) {
      return CARD_KINDS.map((kind) => ({
        label: cardKindLabel(kind),
        rows: lines()
          .filter((line) => line.card.kind === kind)
          .map(({ card, count }) => ({ ...card, count })),
      })).filter((group) => group.rows.length > 0);
    }
    const rows = props.pages.flatMap((page) => {
      const count = props.deck.cards[page.id];
      return count === undefined ? [] : [{ ...page, count, cost: null, image: undefined }];
    });
    return [{ label: t("page.play.cards-title"), rows }];
  };
  const hero = () => props.pages.find((page) => page.id === props.deck.hero);
  const gone = () => (props.game ? goneIn(props.deck, props.game).length : 0);

  return (
    <div class="flex flex-col gap-8">
      <Show when={hero()}>
        {(hero) => (
          <p class="text-default">
            {`${t("page.play.hero")}: `}
            <a
              href={wikiUrl(hero().address)}
              class="inline-flex items-center text-primary-500 hover:underline"
            >
              {hero().name}
            </a>
          </p>
        )}
      </Show>
      <div class="grid gap-8 md:grid-cols-2">
        <For each={groups()}>
          {(group) => (
            <section class="flex flex-col gap-2">
              <h2 class="text-xl font-bold text-highlighted">{group.label}</h2>
              <ul class="flex flex-col gap-1">
                <For each={group.rows}>
                  {(row) => (
                    <li class="flex items-center gap-3 text-default">
                      <span class="w-8 text-right text-muted">{`${row.count}×`}</span>
                      <Show when={row.image}>
                        {(image) => (
                          <img
                            src={wikiImage(image())}
                            alt=""
                            loading="lazy"
                            class="size-8 rounded object-cover"
                          />
                        )}
                      </Show>
                      <a
                        href={wikiUrl(row.address)}
                        class="flex flex-1 items-center hover:underline"
                      >
                        {row.name}
                      </a>
                      <Show when={row.cost !== null}>
                        <span
                          class="text-sm text-muted"
                          title={t("page.play.editor.cost", { cost: row.cost ?? 0 })}
                        >
                          {row.cost}
                        </span>
                      </Show>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          )}
        </For>
      </div>
      <Show when={gone() > 0}>
        <p class="text-sm text-warning-500">{t("page.play.gone", { count: gone() })}</p>
      </Show>
      <ManaCurve lines={lines()} />
    </div>
  );
};
