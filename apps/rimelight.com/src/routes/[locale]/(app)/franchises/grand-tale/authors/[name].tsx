import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { useParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { BuildCard, PlayPage, Problem } from "#components/franchises/grand-tale/play";
import {
  type Author,
  type BuildRow,
  createGame,
  createMe,
  type Kind,
  listBuilds,
  markAuthor,
  playUrl,
  readAuthor,
  signInHere,
} from "#content/builds";

type Shown = { author: Author; decks: BuildRow[]; guides: BuildRow[] };

/** A player as others see them, with what they share. */
export const AuthorPage: Component = () => {
  const params = useParams<{ name: string }>();
  const [me] = createMe();
  const player = createMemo(() => !!me());
  const game = createGame();
  const [asked, setAsked] = createSignal(0);
  const [problem, setProblem] = createSignal<string | null>(null);
  const shown = createMemo<Shown | null | undefined>(
    async () => {
      asked();
      player();
      const name = decodeURIComponent(params.name);
      const list = async (kind: Kind) =>
        (await listBuilds({ kind, author: name }, 3))?.builds ?? [];
      const [author, decks, guides] = await Promise.all([
        readAuthor(name),
        list("deck"),
        list("guide"),
      ]);
      return author && { author, decks, guides };
    },
    { loadingValue: undefined },
  );
  const mark = async (author: Author, kind: "follow" | "block"): Promise<void> => {
    if (!me()) return window.location.assign(signInHere());
    const answer = await markAuthor(author.name, kind, author.mark !== kind);
    setProblem("problem" in answer ? answer.problem : null);
    setAsked((count) => count + 1);
  };
  useHead(() =>
    createPageHead({
      title: shown()?.author.name ?? t("page.play.shared"),
      noindex: !shown(),
    }),
  );
  const parts = (now: Shown) =>
    [
      { title: t("page.play.decks"), builds: now.decks },
      { title: t("page.play.guides"), builds: now.guides },
    ].filter((part) => part.builds.length > 0);

  return (
    <PlayPage>
      <Show
        when={shown()}
        fallback={
          <p class="py-12 text-muted">
            {shown() === null ? t("page.play.no-author") : t("page.play.loading")}
          </p>
        }
      >
        {(now) => (
          <div class="flex flex-col gap-8">
            <header class="flex flex-col gap-3">
              <h1 class="text-4xl font-extrabold text-highlighted">{now().author.name}</h1>
              <p class="text-sm text-muted">
                {t("page.play.followers", { count: now().author.followers })}
              </p>
              <Show when={now().author.about}>
                <p class="max-w-3xl whitespace-pre-line text-default">{now().author.about}</p>
              </Show>
              <div class="flex flex-wrap gap-2">
                <Show
                  when={!now().author.mine}
                  fallback={<RLButton label={t("page.play.change-it")} href={playUrl("mine")} />}
                >
                  <RLButton
                    leadingIcon="i-lucide-bell"
                    variant={now().author.mark === "follow" ? "soft" : "solid"}
                    label={
                      now().author.mark === "follow"
                        ? t("page.play.following")
                        : t("page.play.follow")
                    }
                    onClick={() => void mark(now().author, "follow")}
                  />
                  <RLButton
                    variant="ghost"
                    label={
                      now().author.mark === "block" ? t("page.play.unblock") : t("page.play.block")
                    }
                    onClick={() => void mark(now().author, "block")}
                  />
                </Show>
              </div>
              <Problem code={problem()} />
            </header>
            <Show
              when={now().author.mark !== "block"}
              fallback={<p class="text-muted">{t("page.play.author-blocked")}</p>}
            >
              <For each={parts(now())}>
                {(part) => (
                  <section class="flex flex-col gap-3">
                    <h2 class="text-2xl font-bold text-highlighted">{part.title}</h2>
                    <For each={part.builds}>
                      {(build) => <BuildCard build={build} game={game()} />}
                    </For>
                  </section>
                )}
              </For>
              <Show when={parts(now()).length === 0}>
                <p class="text-muted">{t("page.play.nothing-shared")}</p>
              </Show>
            </Show>
          </div>
        )}
      </Show>
    </PlayPage>
  );
};

export default AuthorPage;
