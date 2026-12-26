/** What the pages for players share: their frame, their words, and a row of a list. */
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, For, Show } from "solid-js";
import { useLocation } from "@solidjs/router";
import { getCurrentLocale, t } from "@rimelight/i18n";
import { RLBadge } from "@rimelight/ui/components/badge/RLBadge.tsx";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLDate } from "@rimelight/ui/components/date/RLDate.tsx";
import { type BuildRow, buildUrl, playUrl, signInHere } from "#content/builds";
import type { CardKind, Library } from "#content/decks";
import { TAGS, TOPICS } from "#space/player-builds-logic";

export const FIELD =
  "rounded-lg border border-default bg-default px-3 py-2 text-sm text-highlighted disabled:opacity-50";
export const PANEL = "rounded-2xl border border-default bg-elevated/50 p-5";

const TAG: Record<(typeof TAGS)[number], () => string> = {
  beginner: () => t("page.play.tag.beginner"),
  budget: () => t("page.play.tag.budget"),
  fast: () => t("page.play.tag.fast"),
  slow: () => t("page.play.tag.slow"),
  fun: () => t("page.play.tag.fun"),
};
const TOPIC: Record<(typeof TOPICS)[number], () => string> = {
  beginner: () => t("page.play.topic.beginner"),
  upgrades: () => t("page.play.topic.upgrades"),
  gathering: () => t("page.play.topic.gathering"),
  dungeons: () => t("page.play.topic.dungeons"),
  bosses: () => t("page.play.topic.bosses"),
  gold: () => t("page.play.topic.gold"),
  decks: () => t("page.play.topic.decks"),
  other: () => t("page.play.topic.other"),
};
const CARD: Record<CardKind, () => string> = {
  hero: () => t("page.play.card.hero"),
  monster: () => t("page.play.card.monster"),
  spell: () => t("page.play.card.spell"),
  enchantment: () => t("page.play.card.enchantment"),
  equipment: () => t("page.play.card.equipment"),
  landmark: () => t("page.play.card.landmark"),
  saga: () => t("page.play.card.saga"),
};
const word = (words: Record<string, () => string>, key: string): string => words[key]?.() ?? key;

export type Option = { value: string; label: string };
export const tagOptions = (): Option[] => TAGS.map((value) => ({ value, label: word(TAG, value) }));
export const topicOptions = (): Option[] =>
  TOPICS.map((value) => ({ value, label: word(TOPIC, value) }));
export const cardKindLabel = (kind: CardKind): string => word(CARD, kind);
export const tagLabel = (build: { kind: string }, tag: string): string =>
  word(build.kind === "guide" ? TOPIC : TAG, tag);

/** The Tales that have guides. Their names are the game's own, the same in every language. */
export const TALES: Option[] = [
  { value: "grand-crusade", label: "Grand Crusade" },
  { value: "tale-c", label: "Tale C" },
];
export const taleLabel = (tale: string): string =>
  TALES.find((known) => known.value === tale)?.label ?? tale;

/** What went wrong, for the reader. */
export function problemText(code: string): string {
  switch (code) {
    case "unauthorized":
      return t("page.play.problem.unauthorized");
    case "too_many":
      return t("page.play.problem.too-many");
    case "name_taken":
      return t("page.play.problem.name-taken");
    case "no_name":
      return t("page.play.account.pick-name");
    case "blocked":
      return t("page.play.account.stopped");
    case "missing_deck":
      return t("page.play.problem.missing-deck");
    case "missing_picture":
      return t("page.play.problem.missing-picture");
    default:
      return t("page.play.failed");
  }
}

export const Problem: Component<{ code: string | null }> = (props) => (
  <Show when={props.code}>
    {(code) => (
      <p class="text-sm text-error-500" role="alert">
        {problemText(code())}{" "}
        <Show when={code() === "unauthorized"}>
          <a class="underline" href={signInHere()}>
            {t("page.play.sign-in")}
          </a>
        </Show>
      </p>
    )}
  </Show>
);

/** A native select with the site's look. An empty value is the first line, `any`. */
export const Pick: Component<{
  label: string;
  any?: string;
  options: Option[];
  value: string;
  onPick: (value: string) => void;
}> = (props) => (
  <select
    aria-label={props.label}
    class={FIELD}
    onChange={(event) => props.onPick(event.currentTarget.value)}
  >
    <Show when={props.any !== undefined}>
      <option value="" selected={props.value === ""}>
        {props.any}
      </option>
    </Show>
    <For each={props.options}>
      {(option) => (
        <option value={option.value} selected={props.value === option.value}>
          {option.label}
        </option>
      )}
    </For>
  </select>
);

export const Field: Component<{ label: string; about?: string; children: JSX.Element }> = (
  props,
) => (
  <label class="flex flex-col gap-1 text-sm">
    <span class="text-muted">{props.label}</span>
    {props.children}
    <Show when={props.about}>
      <span class="text-xs text-muted">{props.about}</span>
    </Show>
  </label>
);

/** Puts a text on the clipboard, and says so for a moment. */
export const CopyButton: Component<{ label: string; icon: string; text: () => string }> = (
  props,
) => {
  const [copied, setCopied] = createSignal(false);
  return (
    <RLButton
      variant="outline"
      leadingIcon={copied() ? "i-lucide-check" : props.icon}
      label={copied() ? t("page.play.copied") : props.label}
      onClick={() => {
        void navigator.clipboard.writeText(props.text()).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        });
      }}
    />
  );
};

/** The way from one of the pages for players to the others. */
export const PlayNav: Component = () => {
  const location = useLocation();
  const links = () => [
    { label: t("page.play.decks"), to: playUrl("decks") },
    { label: t("page.play.guides"), to: playUrl("guides") },
    { label: t("page.play.database"), to: playUrl("wiki") },
    { label: t("page.play.patch-notes"), to: playUrl("wiki/changes") },
    { label: t("page.play.mine"), to: playUrl("mine") },
  ];
  const under = (to: string) => `${location.pathname}/`.startsWith(`${to}/`);
  // The patch notes are inside the database's address, so the longest one counts.
  const here = () =>
    links()
      .map((link) => link.to)
      .filter(under)
      .sort((a, b) => b.length - a.length)[0];
  return (
    <nav
      class="mb-8 flex gap-1 overflow-x-auto border-b border-default"
      aria-label={t("page.play.sections")}
    >
      <For each={links()}>
        {(link) => (
          <a
            href={link.to}
            aria-current={here() === link.to ? "page" : undefined}
            class={`flex shrink-0 items-center whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              here() === link.to
                ? "border-primary-500 text-highlighted"
                : "border-transparent text-muted hover:text-highlighted"
            }`}
          >
            {link.label}
          </a>
        )}
      </For>
    </nav>
  );
};

/** The frame of the pages for players. */
export const PlayPage: Component<{ children: JSX.Element }> = (props) => (
  <div class="mx-auto max-w-5xl px-4 pb-16 pt-8">
    <PlayNav />
    {props.children}
  </div>
);

/** A deck or a guide in a list. */
export const BuildCard: Component<{
  build: BuildRow;
  game?: Library | null | undefined;
  /** It changed since the reader last looked. */
  fresh?: boolean;
}> = (props) => {
  const about = () => {
    const { kind, hero, summary } = props.build;
    return kind === "guide" ? summary : (hero && props.game?.cards.get(hero)?.name) || null;
  };
  const cards = () => Object.values(props.build.cards ?? {}).reduce((sum, count) => sum + count, 0);
  return (
    <a
      href={buildUrl(props.build.address)}
      class="flex flex-col gap-2 rounded-2xl border border-default bg-elevated/50 p-5 transition-colors hover:border-primary-500/50"
    >
      <span class="flex flex-wrap items-center gap-2">
        <span class="text-lg font-bold text-highlighted">{props.build.name}</span>
        <Show when={props.fresh}>
          <RLBadge label={t("page.play.account.new")} />
        </Show>
        <Show when={props.build.featured}>
          <RLBadge color="success" variant="soft" label={t("page.play.featured")} />
        </Show>
        <Show when={props.build.removed}>
          <RLBadge color="error" variant="soft" label={t("page.play.removed")} />
        </Show>
        <Show when={props.build.visibility !== "everyone"}>
          <RLBadge
            color="neutral"
            variant="soft"
            label={
              props.build.visibility === "me" ? t("page.play.only-me") : t("page.play.link-only")
            }
          />
        </Show>
      </span>
      <Show when={about()}>
        <span class="text-default">{about()}</span>
      </Show>
      <span class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span>
          {t("page.play.by", { name: props.build.author ?? t("page.play.former-player") })}
        </span>
        <Show when={props.build.kind === "deck"}>
          <span>{t("page.play.cards", { count: cards() })}</span>
        </Show>
        <For each={props.build.tags}>{(tag) => <span>{tagLabel(props.build, tag)}</span>}</For>
        <span>{t("page.play.votes", { count: props.build.votes })}</span>
        <span>{t("page.play.followers", { count: props.build.followers })}</span>
        <span>{t("page.play.version", { version: props.build.version })}</span>
        <RLDate date={new Date(props.build.updated_at)} locale={getCurrentLocale()} />
      </span>
    </a>
  );
};
