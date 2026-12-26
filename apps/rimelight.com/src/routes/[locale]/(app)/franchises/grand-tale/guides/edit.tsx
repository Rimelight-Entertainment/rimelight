import { type Component, createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { useSearchParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import { RLModal } from "@rimelight/ui/components/modal/RLModal.tsx";
import { RLTextarea } from "@rimelight/ui/components/textarea/RLTextarea.tsx";
import { GuideView } from "#components/franchises/grand-tale/GuideView";
import {
  Field,
  PANEL,
  Pick,
  PlayPage,
  Problem,
  TALES,
  topicOptions,
} from "#components/franchises/grand-tale/play";
import { ShareBox } from "#components/franchises/grand-tale/ShareBox";
import {
  changedSince,
  createGame,
  keepDraft,
  readBuild,
  readDraft,
  sendPicture,
  type Visibility,
} from "#content/builds";
import { fold, type GamePage, type Library } from "#content/decks";
import {
  addressIn,
  fromWriter,
  mentionOf,
  mentionsKnown,
  pictureLine,
  place,
  toBlocks,
  toText,
  toWriter,
  videoIn,
} from "#content/guides";
import {
  BLOCKS_MAX,
  GUIDE_MAX,
  mentionsOf,
  NAME_MAX,
  oneLine,
  PICTURES_MAX,
  SUMMARY_MAX,
} from "#space/player-builds-logic";

type Draft = {
  address: string | null;
  /** The revision on the website that this was started from. */
  base: number;
  name: string;
  tale: string;
  summary: string;
  topic: string;
  /** With ids in place of names, so a mention survives a new name and another language. */
  text: string;
  visibility: Visibility;
  version: string;
};

/** What the page starts with: the draft that was kept, the guide that is changed, or an empty one. */
async function start(
  key: string,
  address: string | undefined,
  tale: string | undefined,
  game: Library,
): Promise<Draft | null> {
  const kept = readDraft<Draft>(key);
  if (address === undefined) {
    const about = TALES.some((known) => known.value === tale) ? tale! : TALES[0]!.value;
    const blank = { address: null, base: 0, name: "", tale: about, summary: "", topic: "" };
    return kept ?? { ...blank, text: "", visibility: "everyone", version: game.version };
  }
  const build = await readBuild(address);
  if (build?.kind !== "guide" || !build.mine) return null;
  if (kept?.base === build.revision) return kept;
  return {
    address: build.address,
    base: build.revision,
    name: build.name,
    tale: build.tale ?? TALES[0]!.value,
    summary: build.summary ?? "",
    topic: build.tags[0] ?? "",
    text: toText(build.blocks ?? []),
    visibility: build.visibility,
    version: build.version,
  };
}

type Asking = "mention" | "video" | "deck";

/** Asks for what a button puts in the text. */
const Ask: Component<{
  what: Asking | null;
  game: Library;
  onClose: () => void;
  onMention: (page: GamePage) => void;
  onLine: (line: string) => void;
}> = (props) => {
  const [words, setWords] = createSignal("");
  const [wrong, setWrong] = createSignal(false);
  let field: HTMLElement | undefined;
  createEffect(
    () => props.what,
    (what) => {
      if (what) requestAnimationFrame(() => field?.focus());
    },
  );
  const close = (): void => {
    setWords("");
    setWrong(false);
    props.onClose();
  };
  const found = createMemo(() => {
    const wanted = fold(words().trim());
    if (props.what !== "mention" || wanted === "") return [];
    const hits = [...props.game.pages.values()].filter(
      (page) => !page.retired && fold(page.name).includes(wanted),
    );
    const early = (page: GamePage) => (fold(page.name).startsWith(wanted) ? 0 : 1);
    return hits.sort((a, b) => early(a) - early(b) || a.name.localeCompare(b.name)).slice(0, 12);
  });
  const label = () =>
    props.what === "mention"
      ? t("page.play.editor.mention-find")
      : props.what === "video"
        ? t("page.play.editor.video-link")
        : t("page.play.editor.deck-link");
  const put = (): void => {
    if (props.what === "mention") {
      const [first] = found();
      if (first) {
        props.onMention(first);
        close();
      }
      return;
    }
    const link = words().trim();
    const video = props.what === "video" ? videoIn(link) : null;
    const address = props.what === "deck" ? addressIn(link) : null;
    if (video === null && address === null) return void setWrong(true);
    props.onLine(
      video === null ? `https://rimelight.com/b/${address}` : `https://youtu.be/${video}`,
    );
    close();
  };
  return (
    <RLModal
      open={props.what !== null}
      onUpdateOpen={(open) => {
        if (!open) close();
      }}
      title={label()}
    >
      <form
        class="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          put();
        }}
      >
        <RLInput
          ref={(element) => {
            field = element;
          }}
          aria-label={label()}
          value={words()}
          onInput={(event) => setWords(event.currentTarget.value)}
          autocomplete="off"
        />
        <Show when={wrong()}>
          <p class="text-sm text-error-500" role="alert">
            {t("page.play.editor.wrong-link")}
          </p>
        </Show>
        <Show
          when={props.what === "mention"}
          fallback={
            <RLButton type="submit" class="self-start" label={t("page.play.editor.put-in")} />
          }
        >
          <ul class="flex max-h-80 flex-col overflow-y-auto">
            <For each={found()}>
              {(page) => (
                <li>
                  <button
                    type="button"
                    class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-elevated"
                    onClick={() => {
                      props.onMention(page);
                      close();
                    }}
                  >
                    <span class="text-highlighted">{page.name}</span>
                    <span class="text-sm text-muted">{page.label}</span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </form>
    </RLModal>
  );
};

/** Writes or changes a guide. */
const GuideEditor: Component<{ draftKey: string; game: Library; first: Draft }> = (props) => {
  const [guide, setGuide] = createSignal<Draft>(props.first);
  // The hashes of the pictures that this guide has or got here.
  const [pictures, setPictures] = createSignal(
    toBlocks(props.first.text).flatMap((block) =>
      block.type === "picture" ? [block.picture] : [],
    ),
  );
  const [typed, setTyped] = createSignal(toWriter(props.first.text, props.game));
  const [preview, setPreview] = createSignal(false);
  const [asking, setAsking] = createSignal<Asking | null>(null);
  const [changed, setChanged] = createSignal<string[]>([]);
  const [sending, setSending] = createSignal(false);
  const [unread, setUnread] = createSignal(false);
  const [problem, setProblem] = createSignal<string | null>(null);
  let area: HTMLTextAreaElement | undefined;
  let file: HTMLInputElement | undefined;
  // Pictures that nobody may see yet: the website shows one only once a guide has it.
  const here = new Map<string, string>();
  // Where the caret was when a dialog took the focus.
  let caret: [number, number] = [typed().length, typed().length];

  const change = (part: Partial<Draft>): void => {
    setGuide((now) => ({ ...now, ...part }));
  };
  const write = (text: string, known = pictures()): void => {
    setTyped(text);
    change({ text: fromWriter(text, props.game, known) });
  };
  const blocks = createMemo(() => toBlocks(guide().text));
  createEffect(guide, (now) => keepDraft(props.draftKey, now));
  createEffect(
    () => guide().version,
    (version) => {
      void changedSince(version, mentionsOf(blocks())).then(setChanged);
    },
  );

  const remember = (): void => {
    if (area) caret = [area.selectionStart, area.selectionEnd];
  };
  const use = (tool: Parameters<typeof place>[3], words = "", known = pictures()): void => {
    const placed = place(typed(), caret[0], caret[1], tool, words);
    caret = [placed.from, placed.to];
    write(placed.text, known);
    requestAnimationFrame(() => {
      area?.focus();
      area?.setSelectionRange(placed.from, placed.to);
    });
  };
  const addPicture = async (picked: File): Promise<void> => {
    setSending(true);
    setUnread(false);
    const sent = await sendPicture(picked);
    setSending(false);
    if (sent === null) return void setUnread(true);
    if ("problem" in sent) return void setProblem(sent.problem);
    setProblem(null);
    here.set(sent.value.hash, sent.value.url);
    const known = [...pictures(), sent.value.hash];
    setPictures(known);
    use("line", pictureLine(sent.value.hash), known);
  };

  const needs = () => {
    const fits =
      blocks().length <= BLOCKS_MAX &&
      guide().text.length <= GUIDE_MAX &&
      blocks().filter((block) => block.type === "picture").length <= PICTURES_MAX;
    return [
      { label: t("page.play.editor.need.name"), done: oneLine(guide().name) !== "" },
      { label: t("page.play.editor.need.summary"), done: oneLine(guide().summary) !== "" },
      { label: t("page.play.editor.need.topic"), done: guide().topic !== "" },
      { label: t("page.play.editor.need.text"), done: blocks().length > 0 },
      ...(guide().text.includes("[[")
        ? [
            {
              label: t("page.play.editor.need.mentions"),
              done: mentionsKnown(guide().text, props.game),
            },
          ]
        : []),
      ...(fits ? [] : [{ label: t("page.play.editor.need.size"), done: false }]),
    ];
  };
  const tools = () => [
    { icon: "i-lucide-bold", label: t("page.play.editor.bold"), run: () => use("bold") },
    { icon: "i-lucide-italic", label: t("page.play.editor.italic"), run: () => use("italic") },
    { icon: "i-lucide-heading", label: t("page.play.editor.heading"), run: () => use("heading") },
    { icon: "i-lucide-list", label: t("page.play.editor.list"), run: () => use("list") },
    {
      icon: "i-lucide-at-sign",
      label: t("page.play.editor.mention"),
      run: () => setAsking("mention"),
    },
    { icon: "i-lucide-image", label: t("page.play.editor.picture"), run: () => file?.click() },
    { icon: "i-lucide-video", label: t("page.play.editor.video"), run: () => setAsking("video") },
    { icon: "i-lucide-layers", label: t("page.play.editor.deck"), run: () => setAsking("deck") },
  ];

  return (
    <div class="flex flex-col gap-6">
      <Show when={changed().length > 0}>
        <section class={`${PANEL} flex flex-col items-start gap-3`}>
          <p class="text-default">
            {t("page.play.editor.changed-guide", {
              version: guide().version,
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
            value={guide().name}
            onInput={(event) => change({ name: event.currentTarget.value.slice(0, NAME_MAX) })}
          />
        </Field>
        <Field label={t("page.play.editor.summary")}>
          <RLInput
            value={guide().summary}
            onInput={(event) =>
              change({ summary: event.currentTarget.value.slice(0, SUMMARY_MAX) })
            }
          />
        </Field>
        <Field label={t("page.play.editor.tale")}>
          <Pick
            label={t("page.play.editor.tale")}
            options={TALES}
            value={guide().tale}
            onPick={(tale) => change({ tale })}
          />
        </Field>
        <Field label={t("page.play.editor.topic")}>
          <Pick
            label={t("page.play.editor.topic")}
            any={t("page.play.editor.need.topic")}
            options={topicOptions()}
            value={guide().topic}
            onPick={(topic) => change({ topic })}
          />
        </Field>
      </div>
      <section class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div
            role="toolbar"
            aria-label={t("page.play.editor.tools")}
            class={`flex flex-wrap gap-1 ${preview() ? "invisible" : ""}`}
          >
            <For each={tools()}>
              {(tool) => (
                <RLButton
                  size="sm"
                  variant="ghost"
                  leadingIcon={tool.icon}
                  label={tool.label}
                  disabled={sending()}
                  onClick={() => tool.run()}
                />
              )}
            </For>
          </div>
          <RLButton
            size="sm"
            variant="outline"
            label={preview() ? t("page.play.editor.write") : t("page.play.editor.preview")}
            onClick={() => setPreview((now) => !now)}
          />
        </div>
        <input
          ref={(element) => {
            file = element;
          }}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          class="hidden"
          aria-label={t("page.play.editor.picture")}
          onChange={(event) => {
            const picked = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (picked) void addPicture(picked);
          }}
        />
        <Show
          when={!preview()}
          fallback={
            <div class={PANEL}>
              <GuideView
                blocks={blocks()}
                names={(id) => props.game.pages.get(id)}
                picture={(hash) => here.get(hash)}
              />
            </div>
          }
        >
          <RLTextarea
            aria-label={t("page.play.editor.text")}
            rows={20}
            value={typed()}
            onUpdateValue={(text) => write(text)}
            onBlur={remember}
            ref={(element) => {
              area = element;
            }}
          />
          <p class="text-sm text-muted">{t("page.play.editor.text-about")}</p>
        </Show>
        <Show when={unread()}>
          <p class="text-sm text-error-500" role="alert">
            {t("page.play.editor.picture-failed")}
          </p>
        </Show>
        <Problem code={problem()} />
      </section>
      <Ask
        what={asking()}
        game={props.game}
        onClose={() => setAsking(null)}
        onMention={(page) => use("mention", mentionOf(props.game, page))}
        onLine={(line) => use("line", line)}
      />
      <ShareBox
        address={guide().address}
        needs={needs()}
        visibility={guide().visibility}
        onVisibility={(visibility) => change({ visibility })}
        build={() => {
          const { name, tale, summary, topic, version, visibility } = guide();
          const parts = { name, tale, summary, tags: [topic], version, visibility };
          return { kind: "guide", ...parts, blocks: blocks() };
        }}
        onSent={() => keepDraft(props.draftKey, null)}
      />
    </div>
  );
};

/** The page that writes a guide, or changes one (`?build=`). */
export const GuideEditPage: Component = () => {
  const [asked] = useSearchParams<{ build?: string; tale?: string }>();
  const game = createGame();
  const [turn, setTurn] = createSignal(0);
  const key = () => (asked.build ? `guide:${asked.build}` : "guide");
  const started = createMemo(
    async () => {
      const [library, at, draftKey] = [game(), turn(), key()];
      if (!library) return library;
      const draft = await start(draftKey, asked.build, asked.tale, library);
      return draft && { draft, library, draftKey, at };
    },
    { loadingValue: undefined },
  );
  const title = () =>
    asked.build ? t("page.play.editor.guide-change") : t("page.play.editor.guide-new");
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
        {(now) => <GuideEditor draftKey={now.draftKey} game={now.library} first={now.draft} />}
      </Show>
    </PlayPage>
  );
};

export default GuideEditPage;
