import type { Component } from "solid-js";
import type { BlockViewProps } from "./ParagraphBlock";

export const OrderedListBlock: Component<BlockViewProps> = (props) => (
  <ol
    class="content-ordered-list list-decimal list-inside space-y-2 my-4 text-base text-neutral-800"
    data-block-id={props.block.id}
  >
    {props.children}
  </ol>
);
