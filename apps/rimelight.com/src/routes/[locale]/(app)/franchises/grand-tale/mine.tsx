import { type Component, createEffect, createSignal, For, Show } from "solid-js";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLModal } from "@rimelight/ui/components/modal/RLModal.tsx";
import { BuildCard, PANEL, Pick, PlayPage, Problem } from "#components/franchises/grand-tale/play";
import { ProfileForm } from "#components/franchises/grand-tale/ProfileForm";
import {
  authorUrl,
  type BuildRow,
  createGame,
  createMe,
  deleteAccount,
  keepDraft,
  markAuthor,
  type Mine,
  playUrl,
  readDraft,
  readMine,
  signInHere,
} from "#content/builds";

/** Deletes the account, after asking what happens to what it shared. */
const DeleteAccount: Component = () => {
  const [open, setOpen] = createSignal(false);
  const [builds, setBuilds] = createSignal<"delete" | "keep">("delete");
  const [problem, setProblem] = createSignal<string | null>(null);
  const run = async (): Promise<void> => {
    const answer = await deleteAccount(builds());
    if ("problem" in answer) return void setProblem(answer.problem);
    window.location.assign("/api/auth/logout");
  };
  return (
    <>
      <RLButton
        variant="ghost"
        color="error"
        class="self-start"
        label={t("page.play.account.delete")}
        onClick={() => setOpen(true)}
      />
      <RLModal
        role="alertdialog"
        open={open()}
        onUpdateOpen={setOpen}
        title={t("page.play.account.delete")}
        description={t("page.play.account.delete-about")}
      >
        <div class="flex flex-col gap-4">
          <Pick
            label={t("page.play.account.delete-shared")}
            options={[
              { value: "delete", label: t("page.play.account.delete-all") },
              { value: "keep", label: t("page.play.account.delete-leave") },
            ]}
            value={builds()}
            onPick={(value) => setBuilds(value === "keep" ? "keep" : "delete")}
          />
          <Problem code={problem()} />
          <div class="flex flex-wrap gap-2">
            <RLButton label={t("page.play.account.delete-keep")} onClick={() => setOpen(false)} />
            <RLButton
              variant="ghost"
              color="error"
              label={t("page.play.account.delete-confirm")}
              onClick={() => void run()}
            />
          </div>
        </div>
      </RLModal>
    </>
  );
};

/** What the signed-in player shares and follows, and how others see them. */
export const MinePage: Component = () => {
  const [me, setMe] = createMe();
  const game = createGame();
  const [mine, setMine] = createSignal<Mine | null>(null);
  const [problem, setProblem] = createSignal<string | null>(null);
  // What was followed and when it last changed, as this browser last showed it.
  const [seen, setSeen] = createSignal<Record<string, string> | null>(null);
  const load = async (): Promise<void> => {
    const answer = await readMine();
    if ("problem" in answer) return void setProblem(answer.problem);
    setMine(answer.value);
    setSeen((before) => before ?? readDraft<Record<string, string>>("seen"));
    const now = answer.value.following.map((build) => [build.address, build.updated_at]);
    keepDraft("seen", Object.fromEntries(now));
  };
  createEffect(
    () => !!me(),
    (player) => {
      if (player) void load();
    },
  );
  const unmark = async (name: string, mark: "follow" | "block"): Promise<void> => {
    const answer = await markAuthor(name, mark, false);
    setProblem("problem" in answer ? answer.problem : null);
    await load();
  };
  const fresh = (build: BuildRow) => seen() !== null && seen()![build.address] !== build.updated_at;
  const parts = (now: Mine) => [
    {
      title: t("page.play.decks"),
      none: t("page.play.no-decks"),
      make: { label: t("page.play.make-deck"), to: playUrl("decks/edit") },
      builds: now.builds.filter((build) => build.kind === "deck"),
    },
    {
      title: t("page.play.guides"),
      none: t("page.play.no-guides"),
      make: { label: t("page.play.write-guide"), to: playUrl("guides/edit") },
      builds: now.builds.filter((build) => build.kind === "guide"),
    },
    {
      title: t("page.play.following"),
      none: t("page.play.account.follow-something"),
      make: null,
      builds: now.following,
    },
  ];
  useHead(() => createPageHead({ title: t("page.play.mine"), noindex: true }));

  return (
    <PlayPage>
      <div class="flex flex-col gap-10">
        <h1 class="text-4xl font-extrabold text-highlighted">{t("page.play.mine")}</h1>
        <Show when={me() === undefined}>
          <p class="text-muted">{t("page.play.loading")}</p>
        </Show>
        <Show when={me() === null}>
          <div class={`${PANEL} flex flex-col items-start gap-3`}>
            <p class="text-default">{t("page.play.account.sign-in-about")}</p>
            <RLButton
              label={t("page.play.sign-in")}
              onClick={() => window.location.assign(signInHere())}
            />
          </div>
        </Show>
        <Problem code={problem()} />
        <Show when={mine()}>
          {(now) => (
            <>
              <For each={parts(now())}>
                {(part) => (
                  <section class="flex flex-col gap-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <h2 class="text-2xl font-bold text-highlighted">{part.title}</h2>
                      <Show when={part.make}>
                        {(make) => (
                          <RLButton
                            variant="outline"
                            leadingIcon="i-lucide-plus"
                            label={make().label}
                            href={make().to}
                          />
                        )}
                      </Show>
                    </div>
                    <For each={part.builds}>
                      {(build) => (
                        <BuildCard
                          build={build}
                          game={game()}
                          fresh={part.make === null && fresh(build)}
                        />
                      )}
                    </For>
                    <Show when={part.builds.length === 0}>
                      <p class="text-muted">{part.none}</p>
                    </Show>
                  </section>
                )}
              </For>
              <Show when={now().authors.length > 0}>
                <section class="flex flex-col gap-3">
                  <h2 class="text-2xl font-bold text-highlighted">
                    {t("page.play.account.authors")}
                  </h2>
                  <ul class="flex flex-col gap-1">
                    <For each={now().authors}>
                      {(author) => (
                        <li class="flex items-center gap-3">
                          <a
                            href={authorUrl(author.name)}
                            class="flex items-center font-medium text-primary-500 hover:underline"
                          >
                            {author.name}
                          </a>
                          <RLButton
                            size="sm"
                            variant="ghost"
                            label={
                              author.mark === "block"
                                ? t("page.play.unblock")
                                : t("page.play.unfollow")
                            }
                            onClick={() => void unmark(author.name, author.mark)}
                          />
                        </li>
                      )}
                    </For>
                  </ul>
                </section>
              </Show>
            </>
          )}
        </Show>
        <Show when={me()}>
          {(player) => (
            <section class="flex flex-col gap-4">
              <h2 class="text-2xl font-bold text-highlighted">{t("page.play.account.title")}</h2>
              <Show when={player().blocked}>
                <p class="text-error-500">{t("page.play.account.stopped")}</p>
              </Show>
              <ProfileForm me={player()} onSaved={setMe} />
              <Show when={player().name}>
                {(name) => (
                  <a
                    href={authorUrl(name())}
                    class="flex items-center self-start text-primary-500 hover:underline"
                  >
                    {t("page.play.account.see")}
                  </a>
                )}
              </Show>
              <DeleteAccount />
            </section>
          )}
        </Show>
      </div>
    </PlayPage>
  );
};

export default MinePage;
