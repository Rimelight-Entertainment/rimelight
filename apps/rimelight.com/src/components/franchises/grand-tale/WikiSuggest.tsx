import { type Component, createSignal, For, Show } from "solid-js";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLTextarea } from "@rimelight/ui/components/textarea/RLTextarea.tsx";
import { suggest, type WikiPage, type WikiWord, wikiUrl } from "#content/wiki";
import { richTextToPlain } from "#content/richtext";
import type { BaseBlock } from "#content/types/blocks";

/** The words of a fact as one text. */
export const wordsText = (words: WikiWord[]): string =>
  words
    .map((word) => {
      if (typeof word === "string") return word;
      return "other" in word ? "" : word.text;
    })
    .join("");

/** What went wrong, for the reader. */
export function problemText(code: string): string {
  switch (code) {
    case "unauthorized":
      return t("page.wiki.suggest.problem.sign-in");
    case "too_many":
      return t("page.wiki.suggest.problem.too-many");
    case "forbidden":
      return t("page.wiki.suggest.problem.not-allowed");
    default:
      return t("page.wiki.suggest.problem.other");
  }
}

/** Where to sign in and come back to this page. */
export const signInUrl = (): string =>
  `/api/auth/login?returnTo=${encodeURIComponent(window.location.pathname)}`;

type Part = { label: string; seen: string };

/** The facts and blocks of a page that a suggestion can be about. */
function partsOf(page: WikiPage): Part[] {
  const facts = page.sections.flatMap((s) =>
    s.facts.map(([label, words]) => ({ label, seen: wordsText(words) })),
  );
  const texts: Part[] = page.intro.map((seen) => ({ label: seen.slice(0, 60), seen }));
  const visit = (block: BaseBlock): void => {
    const seen = richTextToPlain(block.props?.["text"] ?? block.props?.["title"], page.language);
    if (seen.trim() !== "") texts.push({ label: seen.slice(0, 60), seen });
    block.children?.forEach(visit);
  };
  page.blocks?.forEach(visit);
  return [...facts, ...texts];
}

/** The "Suggest a fix" form under a page. */
export const WikiSuggest: Component<{ page: WikiPage; version: string }> = (props) => {
  const [open, setOpen] = createSignal(false);
  const [about, setAbout] = createSignal(-1);
  const [text, setText] = createSignal("");
  const [state, setState] = createSignal<"" | "sending" | "sent">("");
  const [problem, setProblem] = createSignal<string | null>(null);

  const send = async (): Promise<void> => {
    const part = partsOf(props.page)[about()];
    const suggestion = {
      record: props.page.id,
      version: props.version,
      language: props.page.language,
      part: part?.label ?? null,
      seen: part?.seen ?? null,
      text: text(),
    };
    setState("sending");
    const failed = await suggest(suggestion);
    setProblem(failed);
    setState(failed === null ? "sent" : "");
    if (failed === null) setText("");
  };

  return (
    <section class="border-t border-default pt-6" aria-label={t("page.wiki.suggest.title")}>
      <Show
        when={state() !== "sent"}
        fallback={
          <p class="text-default" role="status">
            {t("page.wiki.suggest.sent")}{" "}
            <a class="text-primary-500 underline" href={wikiUrl("suggestions")}>
              {t("page.wiki.my-suggestions")}
            </a>
          </p>
        }
      >
        <Show
          when={open()}
          fallback={
            <RLButton
              variant="outline"
              label={t("page.wiki.suggest.title")}
              onClick={() => setOpen(true)}
            />
          }
        >
          <form
            class="flex flex-col gap-4 max-w-2xl"
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            <label class="flex flex-col gap-1 text-sm text-muted">
              {t("page.wiki.suggest.about")}
              <select
                class="rounded-lg border border-default bg-default px-3 py-2 text-highlighted"
                onChange={(event) => setAbout(Number(event.currentTarget.value))}
              >
                <option value="-1">{t("page.wiki.suggest.whole-page")}</option>
                <For each={partsOf(props.page)}>
                  {(part, i) => <option value={i()}>{part.label}</option>}
                </For>
              </select>
            </label>
            <label class="flex flex-col gap-1 text-sm text-muted">
              {t("page.wiki.suggest.text")}
              <RLTextarea rows={4} required value={text()} onUpdateValue={setText} />
            </label>
            <Show when={problem()}>
              {(code) => (
                <p class="text-error-500" role="alert">
                  {problemText(code())}{" "}
                  <Show when={code() === "unauthorized"}>
                    <a class="underline" href={signInUrl()}>
                      {t("app.header.actions.sign-in")}
                    </a>
                  </Show>
                </p>
              )}
            </Show>
            <div class="flex gap-3">
              <RLButton
                type="submit"
                label={t("page.wiki.suggest.send")}
                disabled={state() === "sending" || text().trim() === ""}
              />
              <RLButton
                variant="ghost"
                label={t("page.wiki.suggest.cancel")}
                onClick={() => setOpen(false)}
              />
            </div>
          </form>
        </Show>
      </Show>
    </section>
  );
};

export default WikiSuggest;
