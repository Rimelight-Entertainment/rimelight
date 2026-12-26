import { type Component, createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { useParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t } from "@rimelight/i18n";
import { RLBadge } from "@rimelight/ui/components/badge/RLBadge.tsx";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { DeckView } from "#components/franchises/grand-tale/DeckView";
import GrandTaleHeader from "#components/franchises/grand-tale/GrandTaleHeader";
import { GuideView } from "#components/franchises/grand-tale/GuideView";
import {
  CopyButton,
  PlayPage,
  Problem,
  tagLabel,
  taleLabel,
} from "#components/franchises/grand-tale/play";
import { ReportDialog } from "#components/franchises/grand-tale/ReportDialog";
import {
  authorUrl,
  type Build,
  buildUrl,
  changedSince,
  createGame,
  createMe,
  markBuild,
  playUrl,
  readBuild,
  signInHere,
} from "#content/builds";
import { toCode } from "#content/decks";
import { minutesOf } from "#content/guides";

/** A shared deck or guide. */
const SharedBuild: Component<{ build: Build; again: () => void; visitor: boolean }> = (props) => {
  const game = createGame();
  const [problem, setProblem] = createSignal<string | null>(null);
  const [reporting, setReporting] = createSignal(false);
  const [changed, setChanged] = createSignal<string[] | null>(null);
  const guide = () => props.build.kind === "guide";
  createEffect(
    () => ({ version: props.build.version, ids: props.build.pages.map((page) => page.id) }),
    ({ version, ids }) => {
      void changedSince(version, ids).then(setChanged);
    },
  );
  const deck = () => ({
    name: props.build.name,
    hero: props.build.hero,
    cards: props.build.cards ?? {},
  });
  const code = createMemo(() => {
    const library = game();
    return library && !guide() ? toCode(deck(), library) : null;
  });
  const has = (mark: string) => props.build.marks.includes(mark);
  const toggle = async (mark: "vote" | "follow"): Promise<void> => {
    const answer = await markBuild(props.build.address, mark, !has(mark));
    setProblem("problem" in answer ? answer.problem : null);
    if ("value" in answer) props.again();
  };
  const names = createMemo(() => new Map(props.build.pages.map((page) => [page.id, page])));

  return (
    <article class="flex flex-col gap-8">
      <header class="flex flex-col gap-3">
        <h1 class="text-4xl font-extrabold text-highlighted">{props.build.name}</h1>
        <Show when={props.build.summary}>
          <p class="text-lg text-default">{props.build.summary}</p>
        </Show>
        <p class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <Show
            when={props.build.author}
            fallback={<span>{t("page.play.by", { name: t("page.play.former-player") })}</span>}
          >
            {(author) => (
              <a
                href={authorUrl(author())}
                class="flex items-center text-primary-500 hover:underline"
              >
                {t("page.play.by", { name: author() })}
              </a>
            )}
          </Show>
          <Show when={props.build.tale}>{(tale) => <span>{taleLabel(tale())}</span>}</Show>
          <For each={props.build.tags}>{(tag) => <span>{tagLabel(props.build, tag)}</span>}</For>
          <span>{t("page.play.votes", { count: props.build.votes })}</span>
          <span>{t("page.play.followers", { count: props.build.followers })}</span>
          <Show when={props.build.blocks}>
            {(blocks) => <span>{t("page.play.minutes", { count: minutesOf(blocks()) })}</span>}
          </Show>
          <Show when={props.build.featured}>
            <RLBadge color="success" variant="soft" label={t("page.play.featured")} />
          </Show>
        </p>
        <p class="text-sm text-muted">
          {t("page.play.version", { version: props.build.version })}
          <Show when={changed()}>
            {(versions) => (
              <span class={versions().length > 0 ? "text-warning-500" : ""}>
                {". "}
                {versions().length === 0
                  ? t("page.play.up-to-date")
                  : t(guide() ? "page.play.changed-guide" : "page.play.changed-deck", {
                      versions: versions().join(", "),
                    })}
              </span>
            )}
          </Show>
        </p>
        <Show when={props.build.original}>
          {(original) => (
            <a
              href={buildUrl(original())}
              class="flex items-center self-start text-sm text-primary-500 hover:underline"
            >
              {t("page.play.see-original")}
            </a>
          )}
        </Show>
        <Show when={props.build.removed}>
          <p class="rounded-xl border border-error-500/40 bg-error-500/10 p-4 text-error-500">
            {t("page.play.removed-notice", { reason: props.build.removed_reason ?? "" })}
          </p>
        </Show>
        <div class="flex flex-wrap gap-2">
          <Show
            when={!props.build.mine}
            fallback={
              <Show when={!props.build.removed}>
                <RLButton
                  leadingIcon="i-lucide-pencil"
                  label={t("page.play.change-it")}
                  href={playUrl(
                    `${guide() ? "guides" : "decks"}/edit?build=${props.build.address}`,
                  )}
                />
              </Show>
            }
          >
            <Show
              when={!props.visitor}
              fallback={
                <RLButton
                  leadingIcon="i-lucide-thumbs-up"
                  label={t("page.play.vote")}
                  onClick={() => window.location.assign(signInHere())}
                />
              }
            >
              <RLButton
                leadingIcon="i-lucide-thumbs-up"
                variant={has("vote") ? "soft" : "solid"}
                aria-pressed={has("vote") ? "true" : "false"}
                label={has("vote") ? t("page.play.voted") : t("page.play.vote")}
                onClick={() => void toggle("vote")}
              />
              <RLButton
                leadingIcon="i-lucide-bell"
                variant={has("follow") ? "soft" : "outline"}
                aria-pressed={has("follow") ? "true" : "false"}
                label={has("follow") ? t("page.play.following") : t("page.play.follow")}
                onClick={() => void toggle("follow")}
              />
            </Show>
          </Show>
          <CopyButton
            icon="i-lucide-link"
            label={t("page.play.copy-link")}
            text={() => window.location.origin + window.location.pathname}
          />
          <Show when={code()}>
            {(code) => (
              <CopyButton icon="i-lucide-copy" label={t("page.play.copy-code")} text={code} />
            )}
          </Show>
          <Show when={!guide() && !props.build.mine}>
            <RLButton
              variant="outline"
              leadingIcon="i-lucide-layers"
              label={t("page.play.own-copy")}
              href={playUrl(`decks/edit?copy=${props.build.address}`)}
            />
          </Show>
          <Show when={!props.build.mine && !props.visitor}>
            <RLButton
              variant="ghost"
              leadingIcon="i-lucide-flag"
              label={t("page.play.report")}
              onClick={() => setReporting(true)}
            />
            <ReportDialog address={props.build.address} open={reporting()} onOpen={setReporting} />
          </Show>
        </div>
        <Problem code={problem()} />
      </header>
      <Show
        when={props.build.blocks}
        fallback={
          <>
            <DeckView deck={deck()} pages={props.build.pages} game={game()} />
            <Show when={props.build.notes?.trim()}>
              {(notes) => (
                <section class="flex flex-col gap-2">
                  <h2 class="text-xl font-bold text-highlighted">{t("page.play.how-to-play")}</h2>
                  <p class="max-w-3xl whitespace-pre-line text-default">{notes()}</p>
                </section>
              )}
            </Show>
            <p class="text-sm text-muted">{t("page.play.in-app")}</p>
          </>
        }
      >
        {(blocks) => <GuideView blocks={blocks()} names={(id) => names().get(id)} />}
      </Show>
    </article>
  );
};

/** What the link of a shared deck or guide opens. */
export const SharedBuildPage: Component = () => {
  const params = useParams<{ address: string }>();
  const [me] = createMe();
  const player = createMemo(() => !!me());
  const [asked, setAsked] = createSignal(0);
  const build = createMemo<Build | null | undefined>(
    async () => {
      // Again for a player: the server doesn't know what is the player's own.
      asked();
      player();
      return readBuild(params.address);
    },
    { loadingValue: undefined },
  );
  // Only what everyone can see belongs in a search engine.
  useHead(() =>
    createPageHead({
      title: build()?.name ?? t("page.play.shared"),
      ...(build()?.summary ? { description: build()!.summary! } : {}),
      noindex: build()?.visibility !== "everyone",
    }),
  );
  return (
    <>
      <GrandTaleHeader />
      <PlayPage>
        <Show
          when={build()}
          fallback={
            <p class="py-12 text-muted">
              {build() === null ? t("page.play.not-found") : t("page.play.loading")}
            </p>
          }
        >
          {(now) => (
            <SharedBuild
              build={now()}
              visitor={!me()}
              again={() => setAsked((count) => count + 1)}
            />
          )}
        </Show>
      </PlayPage>
    </>
  );
};

export default SharedBuildPage;
