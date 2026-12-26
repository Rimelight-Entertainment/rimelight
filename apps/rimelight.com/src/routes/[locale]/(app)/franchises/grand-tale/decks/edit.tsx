import { type Component, createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { useSearchParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import { RLTextarea } from "@rimelight/ui/components/textarea/RLTextarea.tsx";
import { ManaCurve } from "#components/franchises/grand-tale/DeckView";
import {
  cardKindLabel,
  CopyButton,
  Field,
  PANEL,
  Pick,
  PlayPage,
  tagOptions,
} from "#components/franchises/grand-tale/play";
import { ShareBox } from "#components/franchises/grand-tale/ShareBox";
import {
  type Build,
  changedSince,
  createGame,
  keepDraft,
  readBuild,
  readDraft,
  type Visibility,
} from "#content/builds";
import {
  byCost,
  CARD_KINDS,
  type CodeProblem,
  type Difference,
  differences,
  fold,
  follow,
  fromCode,
  goneIn,
  type Library,
  linesOf,
  type Snapshot,
  toCode,
  totalOf,
  withCard,
} from "#content/decks";
import { NAME_MAX, NOTES_MAX, oneLine } from "#space/player-builds-logic";

type Draft = Snapshot & {
  address: string | null;
  /** The revision on the website that this was started from. */
  base: number;
  tags: string[];
  visibility: Visibility;
  version: string;
  original: string | null;
  /** The player looked at what changed in the original. */
  seen: boolean;
};

const empty = (version: string): Draft => ({
  address: null,
  base: 0,
  name: "",
  hero: null,
  cards: {},
  notes: "",
  tags: [],
  visibility: "everyone",
  version,
  original: null,
  seen: false,
});

const snapshotOf = (build: Build): Snapshot => ({
  name: build.name,
  hero: build.hero,
  cards: build.cards ?? {},
  notes: build.notes ?? "",
});

/** What the page starts with: the draft that was kept, the deck that is changed or copied, or an empty one. */
async function start(
  key: string,
  asked: { build?: string | undefined; copy?: string | undefined },
  game: Library,
): Promise<{ draft: Draft; original: Build | null } | null> {
  const kept = readDraft<Draft>(key);
  const from = asked.build ?? asked.copy;
  if (from === undefined) return { draft: kept ?? empty(game.version), original: null };
  const build = await readBuild(from);
  if (build?.kind !== "deck") return null;
  if (asked.build === undefined) {
    const copy = { ...empty(build.version), ...snapshotOf(build), original: build.address };
    return { draft: kept ?? copy, original: null };
  }
  if (!build.mine) return null;
  const { address, revision, tags, visibility, version, original } = build;
  const mine: Draft = {
    ...snapshotOf(build),
    address,
    base: revision,
    tags,
    visibility,
    version,
    original,
    seen: false,
  };
  const draft = kept?.base === revision ? kept : mine;
  const now = original && build.original_seen ? await readBuild(original) : null;
  const changed = now && now.revision > build.original_seen!.revision && !draft.seen;
  // What the owner saw goes with it, for the difference.
  return { draft, original: changed ? { ...now, original_seen: build.original_seen } : null };
}

/** Makes or changes a deck. */
const DeckEditor: Component<{
  draftKey: string;
  game: Library;
  first: Draft;
  original: Build | null;
}> = (props) => {
  const [deck, setDeck] = createSignal<Draft>(props.first);
  const [original, setOriginal] = createSignal(props.original);
  const [changed, setChanged] = createSignal<string[]>([]);
  const [find, setFind] = createSignal("");
  const [kind, setKind] = createSignal("");
  const [cost, setCost] = createSignal("");
  const [code, setCode] = createSignal("");
  const [codeProblem, setCodeProblem] = createSignal<CodeProblem | null>(null);
  const change = (part: Partial<Draft>): void => {
    setDeck((now) => ({ ...now, ...part }));
  };
  createEffect(deck, (now) => keepDraft(props.draftKey, now));
  createEffect(
    () => deck().version,
    (version) => {
      const ids = [...Object.keys(deck().cards), ...(deck().hero ? [deck().hero!] : [])];
      void changedSince(version, ids).then(setChanged);
    },
  );

  const all = [...props.game.cards.values()].filter((card) => !card.retired).sort(byCost);
  const heroes = all.filter((card) => card.kind === "hero");
  const others = all.filter((card) => card.kind !== "hero");
  const costs = [...new Set(others.flatMap((card) => (card.cost === null ? [] : [card.cost])))];
  const fitting = createMemo(() =>
    others.filter(
      (card) =>
        fold(card.name).includes(fold(find().trim())) &&
        (kind() === "" || card.kind === kind()) &&
        (cost() === "" || card.cost === Number(cost())),
    ),
  );
  const lines = createMemo(() => linesOf(deck(), props.game));
  const gone = () => goneIn(deck(), props.game);
  const hero = () => {
    const card = deck().hero === null ? undefined : props.game.cards.get(deck().hero!);
    return card?.retired === false ? card : null;
  };
  const add = (id: string, by: number) => setDeck((now) => withCard(now, id, by));
  const own = createMemo(() => toCode({ ...deck(), name: oneLine(deck().name) }, props.game));

  const bring = (): void => {
    const read = fromCode(code(), props.game);
    if (typeof read === "string") return void setCodeProblem(read);
    setCodeProblem(null);
    setCode("");
    change({ hero: read.hero, cards: read.cards, name: read.name || deck().name });
  };
  const codeText = (problem: CodeProblem): string =>
    problem === "unknown"
      ? t("page.play.editor.code.unknown")
      : problem === "broken"
        ? t("page.play.editor.code.broken")
        : t("page.play.editor.code.not-a-code");

  const nameOf = (id: string | null): string =>
    (id && props.game.pages.get(id)?.name) || t("page.play.editor.nothing");
  const differenceText = (difference: Difference): string => {
    switch (difference.what) {
      case "name":
        return t("page.play.editor.name");
      case "notes":
        return t("page.play.editor.notes");
      case "hero":
        return `${t("page.play.hero")}: ${nameOf(difference.before)} → ${nameOf(difference.now)}`;
      case "card":
        return `${nameOf(difference.id)}: ${difference.before} → ${difference.now}`;
    }
  };
  const answerOriginal = (now: Build, take: boolean): void => {
    setDeck((mine) => ({
      ...(take ? follow(mine, now.original_seen!, snapshotOf(now)) : mine),
      seen: true,
    }));
    setOriginal(null);
  };

  const needs = () => [
    { label: t("page.play.editor.need.name"), done: oneLine(deck().name) !== "" },
    { label: t("page.play.editor.need.hero"), done: hero() !== null },
    { label: t("page.play.editor.need.cards"), done: totalOf(deck()) > 0 },
  ];

  return (
    <div class="flex flex-col gap-8">
      <Show when={original()}>
        {(now) => (
          <section class={`${PANEL} flex flex-col gap-3`}>
            <p class="font-bold text-highlighted">{t("page.play.editor.original-changed")}</p>
            <ul class="flex list-disc flex-col gap-1 pl-6 text-default">
              <For each={differences(now().original_seen!, snapshotOf(now()))}>
                {(difference) => <li>{differenceText(difference)}</li>}
              </For>
            </ul>
            <div class="flex flex-wrap gap-2">
              <RLButton
                label={t("page.play.editor.original-take")}
                onClick={() => answerOriginal(now(), true)}
              />
              <RLButton
                variant="ghost"
                label={t("page.play.editor.original-keep")}
                onClick={() => answerOriginal(now(), false)}
              />
            </div>
          </section>
        )}
      </Show>
      <Show when={changed().length > 0}>
        <section class={`${PANEL} flex flex-col items-start gap-3`}>
          <p class="text-default">
            {t("page.play.editor.changed-deck", {
              version: deck().version,
              versions: changed().join(", "),
            })}
          </p>
          <RLButton
            variant="outline"
            label={t("page.play.editor.checked")}
            onClick={() => change({ version: props.game.version })}
          />
        </section>
      </Show>
      <div class="grid gap-4 sm:grid-cols-2">
        <Field label={t("page.play.editor.name")}>
          <RLInput
            value={deck().name}
            onInput={(event) => change({ name: event.currentTarget.value.slice(0, NAME_MAX) })}
          />
        </Field>
        <Field label={t("page.play.hero")}>
          <Pick
            label={t("page.play.hero")}
            any={t("page.play.editor.no-hero")}
            options={heroes.map((card) => ({ value: card.id, label: card.name }))}
            value={hero()?.id ?? ""}
            onPick={(id) => change({ hero: id || null })}
          />
        </Field>
      </div>
      <div class="grid gap-8 md:grid-cols-2">
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-bold text-highlighted">{t("page.play.editor.find-card")}</h2>
          <p class="text-sm text-muted">{t("page.play.editor.click-card")}</p>
          <div class="flex flex-wrap gap-2">
            <RLInput
              type="search"
              leadingIcon="i-lucide-search"
              aria-label={t("page.play.editor.find-card")}
              placeholder={t("page.play.editor.find-card")}
              value={find()}
              onInput={(event) => setFind(event.currentTarget.value)}
              class="min-w-40 flex-1"
            />
            <Pick
              label={t("page.play.editor.any-type")}
              any={t("page.play.editor.any-type")}
              options={CARD_KINDS.filter((known) => known !== "hero").map((value) => ({
                value,
                label: cardKindLabel(value),
              }))}
              value={kind()}
              onPick={setKind}
            />
            <Pick
              label={t("page.play.editor.any-cost")}
              any={t("page.play.editor.any-cost")}
              options={costs.map((value) => ({
                value: String(value),
                label: t("page.play.editor.cost", { cost: value }),
              }))}
              value={cost()}
              onPick={setCost}
            />
          </div>
          <ul class="flex max-h-[32rem] flex-col overflow-y-auto rounded-2xl border border-default">
            <For each={fitting()}>
              {(card) => (
                <li>
                  <button
                    type="button"
                    onClick={() => add(card.id, 1)}
                    class="flex w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-elevated"
                  >
                    <span class="flex-1">
                      <span class="block font-medium text-highlighted">{card.name}</span>
                      <span class="text-xs text-muted">{cardKindLabel(card.kind)}</span>
                    </span>
                    <span class="text-sm text-muted">{card.cost}</span>
                  </button>
                </li>
              )}
            </For>
          </ul>
          <Show when={fitting().length === 0}>
            <p class="text-sm text-muted">{t("page.play.editor.no-card")}</p>
          </Show>
        </section>
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-bold text-highlighted">
            {t("page.play.cards", { count: totalOf(deck()) })}
          </h2>
          <ul class="flex flex-col gap-1">
            <For each={lines()} keyed={(line) => line.card.id}>
              {(line) => (
                <li class="flex items-center gap-2 text-default">
                  <span class="flex-1">{line().card.name}</span>
                  <RLButton
                    size="xs"
                    variant="ghost"
                    icon="i-lucide-minus"
                    aria-label={t("page.play.editor.one-less", { name: line().card.name })}
                    onClick={() => add(line().card.id, -1)}
                  />
                  <span class="w-6 text-center font-bold text-highlighted">{line().count}</span>
                  <RLButton
                    size="xs"
                    variant="ghost"
                    icon="i-lucide-plus"
                    aria-label={t("page.play.editor.one-more", { name: line().card.name })}
                    onClick={() => add(line().card.id, 1)}
                  />
                </li>
              )}
            </For>
          </ul>
          <Show when={gone().length > 0}>
            <p class="flex flex-wrap items-center gap-2 text-sm text-warning-500">
              {t("page.play.gone", { count: gone().length })}
              <RLButton
                size="xs"
                variant="outline"
                label={t("page.play.editor.take-out")}
                onClick={() => {
                  const out = new Set(gone());
                  const left = Object.entries(deck().cards).filter(([id]) => !out.has(id));
                  change({ cards: Object.fromEntries(left) });
                }}
              />
            </p>
          </Show>
          <ManaCurve lines={lines()} />
          <Show when={totalOf(deck()) > 0 && own()}>
            {(code) => (
              <div>
                <CopyButton icon="i-lucide-copy" label={t("page.play.copy-code")} text={code} />
              </div>
            )}
          </Show>
          <form
            class="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              bring();
            }}
          >
            <Field label={t("page.play.editor.bring")} about={t("page.play.editor.bring-about")}>
              <RLInput
                placeholder="TC1-"
                value={code()}
                onInput={(event) => setCode(event.currentTarget.value)}
                autocomplete="off"
              />
            </Field>
            <Show when={codeProblem()}>
              {(problem) => (
                <p class="text-sm text-error-500" role="alert">
                  {codeText(problem())}
                </p>
              )}
            </Show>
            <RLButton
              type="submit"
              variant="outline"
              class="self-start"
              disabled={code().trim() === ""}
              label={t("page.play.editor.bring-in")}
            />
          </form>
        </section>
      </div>
      <Field label={t("page.play.editor.notes")} about={t("page.play.editor.notes-about")}>
        <RLTextarea
          rows={6}
          value={deck().notes}
          onUpdateValue={(notes) => change({ notes: notes.slice(0, NOTES_MAX) })}
        />
      </Field>
      <fieldset class="flex flex-wrap gap-4 text-sm text-default">
        <legend class="mb-2 text-muted">{t("page.play.editor.good-for")}</legend>
        <For each={tagOptions()}>
          {(tag) => (
            <label class="flex items-center gap-2">
              <input
                type="checkbox"
                checked={deck().tags.includes(tag.value)}
                onChange={(event) => {
                  const rest = deck().tags.filter((other) => other !== tag.value);
                  change({ tags: event.currentTarget.checked ? [...rest, tag.value] : rest });
                }}
              />
              {tag.label}
            </label>
          )}
        </For>
      </fieldset>
      <ShareBox
        address={deck().address}
        needs={needs()}
        visibility={deck().visibility}
        onVisibility={(visibility) => change({ visibility })}
        build={() => {
          const { name, hero, cards, notes, tags, version, visibility, original, seen } = deck();
          const parts = { name, hero, cards, notes, tags, version, visibility };
          return { kind: "deck", ...parts, original, seen };
        }}
        onSent={() => keepDraft(props.draftKey, null)}
      />
    </div>
  );
};

/** The page that makes a deck, changes one (`?build=`) or copies one (`?copy=`). */
export const DeckEditPage: Component = () => {
  const [asked] = useSearchParams<{ build?: string; copy?: string }>();
  const game = createGame();
  const [turn, setTurn] = createSignal(0);
  const key = () =>
    asked.build ? `deck:${asked.build}` : asked.copy ? `deck-copy:${asked.copy}` : "deck";
  const started = createMemo(
    async () => {
      const [library, at, draftKey] = [game(), turn(), key()];
      if (!library) return library;
      const first = await start(draftKey, { build: asked.build, copy: asked.copy }, library);
      return first && { ...first, library, draftKey, at };
    },
    { loadingValue: undefined },
  );
  const title = () =>
    asked.build ? t("page.play.editor.deck-change") : t("page.play.editor.deck-new");
  useHead(() => createPageHead({ title: title(), noindex: true }));
  return (
    <PlayPage>
      <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div class="flex flex-col gap-2">
          <h1 class="text-4xl font-extrabold text-highlighted">{title()}</h1>
          <p class="text-default">{t("page.play.editor.kept")}</p>
        </div>
        <Show when={started()}>
          <RLButton
            variant="ghost"
            label={t("page.play.editor.start-over")}
            onClick={() => {
              keepDraft(key(), null);
              setTurn((count) => count + 1);
            }}
          />
        </Show>
      </header>
      <Show
        when={started()}
        keyed
        fallback={
          <p class="py-12 text-muted">
            {game() === null
              ? t("page.play.editor.no-game")
              : started() === null
                ? t("page.play.not-found")
                : t("page.play.loading")}
          </p>
        }
      >
        {(now) => (
          <DeckEditor
            draftKey={now.draftKey}
            game={now.library}
            first={now.draft}
            original={now.original}
          />
        )}
      </Show>
    </PlayPage>
  );
};

export default DeckEditPage;
