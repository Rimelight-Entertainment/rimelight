import { type Component, For } from "solid-js";
import { BlockRenderer, type PublicEntry } from "@rimelight/cms/solid";
import { siteBlockRenderers } from "#components/blocks";

/**
 * Renders a doc's blocks. The site's block renderers apply at every depth; the component reference
 * blocks (ComponentApi and the rest) read the design docs bundle themselves.
 */
export const DocBlocks: Component<{ blocks: PublicEntry["blocks"]; locale: string }> = (props) => (
  <For each={props.blocks}>
    {(block) => (
      <BlockRenderer block={block} locale={props.locale} components={siteBlockRenderers} />
    )}
  </For>
);
