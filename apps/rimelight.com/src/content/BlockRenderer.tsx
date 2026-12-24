import { For, Show, type Component } from "solid-js";
import { Dynamic } from "@solidjs/web";
import type { BaseBlock } from "./types/blocks";
import { blockRenderers } from "./renderers";

export interface BlockRendererProps {
  block: BaseBlock;
  locale?: string | undefined;
  /** How many sections this block is nested in, which sets its heading level. */
  sectionDepth?: number | undefined;
  /** Position among its siblings (a step's number). */
  index?: number | undefined;
}

/** One block with its children. A type without a renderer shows only its children. */
export const BlockRenderer: Component<BlockRendererProps> = (props) => {
  const depth = () => props.sectionDepth ?? 0;
  const component = () => blockRenderers[props.block.type];
  const children = () => (
    <BlockList
      blocks={props.block.children ?? []}
      locale={props.locale}
      sectionDepth={props.block.type === "SectionBlock" ? depth() + 1 : depth()}
    />
  );

  return (
    <Show when={component()} fallback={children()}>
      <Dynamic
        component={component()!}
        block={props.block}
        locale={props.locale ?? "en"}
        sectionDepth={depth()}
        index={props.index ?? 0}
      >
        {children()}
      </Dynamic>
    </Show>
  );
};

/** The blocks of a page, in order. */
export const BlockList: Component<{
  blocks: BaseBlock[];
  locale?: string | undefined;
  sectionDepth?: number | undefined;
}> = (props) => (
  <For each={props.blocks}>
    {(block, i) => (
      <BlockRenderer
        block={block}
        locale={props.locale}
        sectionDepth={props.sectionDepth}
        index={i()}
      />
    )}
  </For>
);
