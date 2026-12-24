import type { Component } from "solid-js";
import type { BlockViewProps } from "./ParagraphBlock";

export const UnorderedListBlock: Component<BlockViewProps> = (props) => (
  <ul
    class="content-unordered-list list-disc list-inside space-y-2 my-4 text-base text-neutral-800"
    data-block-id={props.block.id}
  >
    {props.children}
  </ul>
);
