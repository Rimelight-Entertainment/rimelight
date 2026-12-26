import { type Component, createMemo, For, Show } from "solid-js";
import { useParams } from "@solidjs/router";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t, getCurrentLocale } from "@rimelight/i18n";
import { RLDate } from "@rimelight/ui/components/date/RLDate.tsx";
import { resolveLabel } from "#content/labels";
import { wiki, type WikiChange, type WikiNotes, wikiUrl } from "#content/wiki";

const kindText = (kind: WikiChange["kind"]): string => {
  switch (kind) {
    case "new":
      return t("page.wiki.change.new");
    case "retired":
      return t("page.wiki.change.retired");
    case "returned":
      return t("page.wiki.change.returned");
    default:
      return t("page.wiki.change.changed");
  }
};

/** The patch notes of one release: what people wrote, and what the compiler found. */
export const WikiNotesPage: Component = () => {
  const params = useParams<{ version: string }>();
  const notes = createMemo<WikiNotes | null | undefined>(async () => wiki.notes(params.version), {
    loadingValue: undefined,
  });
  /** The changes under the name of their type, in the reader's language or in English. */
  const groups = () => {
    const out = new Map<string, { id: string; address: string; change: WikiChange }[]>();
    for (const row of notes()?.changes ?? []) {
      const change = (row[getCurrentLocale()] ?? row["en"]) as WikiChange;
      const group = out.get(row.type) ?? [];
      group.push({ id: row.id, address: row.address, change });
      out.set(row.type, group);
    }
    return [...out].sort(([a], [b]) => a.localeCompare(b));
  };
  useHead(() =>
    createPageHead({
      title: `${t("page.wiki.patch-notes")} ${params.version}`,
      description: resolveLabel(notes()?.text, getCurrentLocale()) || t("page.wiki.description"),
      noindex: notes() === null,
    }),
  );

  return (
    <Show
      when={notes()}
      fallback={
        <p class="py-12 text-muted">
          {notes() === null ? t("page.wiki.not-found") : t("page.wiki.loading")}
        </p>
      }
    >
      {(now) => (
        <article class="flex flex-col gap-8">
          <header class="flex flex-col gap-2">
            <a href={wikiUrl("changes")} class="text-sm text-primary-500 hover:underline">
              {t("page.wiki.patch-notes")}
            </a>
            <h1 class="text-4xl font-extrabold text-highlighted">{now().version}</h1>
            <p class="text-sm text-muted">
              <RLDate date={new Date(now().date)} locale={getCurrentLocale()} />
            </p>
            <p class="whitespace-pre-line text-lg text-default">
              {resolveLabel(now().text, getCurrentLocale())}
            </p>
            <Show when={now().first}>
              <p class="text-default">{t("page.wiki.first-release")}</p>
            </Show>
          </header>
          <For each={groups()}>
            {([type, rows]) => (
              <section class="flex flex-col gap-4">
                <h2 class="text-2xl font-bold text-highlighted">{type}</h2>
                <For each={rows}>
                  {(row) => (
                    <div id={row.id} class="scroll-mt-32">
                      <h3 class="font-bold text-highlighted">
                        <a href={wikiUrl(row.address)} class="hover:underline">
                          {row.change.name}
                        </a>
                        <span class="ml-2 text-sm font-normal text-primary-500">
                          {kindText(row.change.kind)}
                        </span>
                      </h3>
                      <ul class="mt-1 list-disc pl-5 text-default">
                        <For each={row.change.facts}>
                          {([label, before, after, verdict]) => (
                            <li class="whitespace-pre-line">
                              {label}: <del class="text-muted">{before ?? "–"}</del>
                              {" → "}
                              {after ?? "–"}
                              <Show when={verdict}>
                                <span
                                  class={`ml-2 text-sm ${verdict === "better" ? "text-success-500" : "text-error-500"}`}
                                >
                                  {verdict === "better"
                                    ? t("page.wiki.change.buff")
                                    : t("page.wiki.change.nerf")}
                                </span>
                              </Show>
                            </li>
                          )}
                        </For>
                        <Show when={row.change.text}>
                          <li>{t("page.wiki.change.text")}</li>
                        </Show>
                      </ul>
                    </div>
                  )}
                </For>
              </section>
            )}
          </For>
        </article>
      )}
    </Show>
  );
};

export default WikiNotesPage;
