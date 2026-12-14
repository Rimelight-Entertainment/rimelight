import { type Component, Show, createMemo } from "solid-js";
import { getCurrentLocale } from "@rimelight/i18n";
import { content, type PublicEntry } from "@rimelight/cms/solid";
import { DocBlocks } from "./DocBlocks";
import { componentSlug, findComponent, loadDocsBundle, type DocsBundle } from "#docs/bundle";
import { defaultComponentBlocks } from "#docs/references";

/**
 * The page of a component: header, examples, API, anatomy, accessibility and guidance, from the
 * design docs bundle. It exists for every component in the bundle with no CMS entry. A CMS entry at
 * `docs/components/<name>`, when there is one, adds its prose above those blocks; it never holds the
 * component's data.
 */
export const ComponentDocPage: Component<{ name: string }> = (props) => {
  const bundle = createMemo<DocsBundle | undefined>(async () => loadDocsBundle(), {
    loadingValue: undefined,
    ssrSource: "client",
  });
  const prose = createMemo<PublicEntry | null | undefined>(
    async () => {
      try {
        return await content.entry("doc", `docs/components/${componentSlug(props.name)}`);
      } catch {
        return null;
      }
    },
    { loadingValue: undefined, ssrSource: "client" },
  );
  const found = () => {
    const b = bundle();
    return b ? findComponent(b, props.name) : undefined;
  };
  return (
    <Show when={bundle()} fallback={<div class="h-24" />}>
      <Show
        when={found()}
        fallback={<p class="py-8 text-danger">Unknown component: {props.name}</p>}
      >
        {(component) => (
          <article class="mx-auto max-w-4xl py-8">
            <Show when={prose()?.blocks?.length}>
              <DocBlocks blocks={prose()?.blocks ?? []} locale={getCurrentLocale()} />
            </Show>
            <DocBlocks
              blocks={defaultComponentBlocks(component().name)}
              locale={getCurrentLocale()}
            />
          </article>
        )}
      </Show>
    </Show>
  );
};

export default ComponentDocPage;
