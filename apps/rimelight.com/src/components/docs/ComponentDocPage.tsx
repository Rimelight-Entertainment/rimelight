import { type Component, Show, createMemo } from "solid-js";
import { getCurrentLocale } from "@rimelight/i18n";
import { DocBlocks } from "./DocBlocks";
import { findComponent, loadDocsBundle, type DocsBundle } from "#docs/bundle";
import { defaultComponentBlocks } from "#docs/references";

/**
 * The default page of a component: header, examples, API, anatomy, accessibility and guidance, from
 * the design docs bundle. It exists for every component in the bundle with no CMS entry.
 */
export const ComponentDocPage: Component<{ name: string }> = (props) => {
  const bundle = createMemo<DocsBundle | undefined>(async () => loadDocsBundle(), {
    loadingValue: undefined,
  });
  const known = () => {
    const b = bundle();
    return b ? findComponent(b, props.name) !== undefined : false;
  };
  return (
    <Show when={bundle()} fallback={<div class="h-24" />}>
      <Show
        when={known()}
        fallback={<p class="py-8 text-danger">Unknown component: {props.name}</p>}
      >
        <article class="mx-auto max-w-4xl py-8">
          <DocBlocks blocks={defaultComponentBlocks(props.name)} locale={getCurrentLocale()} />
        </article>
      </Show>
    </Show>
  );
};

export default ComponentDocPage;
