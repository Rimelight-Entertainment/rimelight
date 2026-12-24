import type { Component } from "solid-js";
import { RichText } from "./inlines";
import type { BlockViewProps } from "./ParagraphBlock";

/** A list item: its text, then the lists nested in it. */
export const ListItemBlock: Component<BlockViewProps> = (props) => (
  <li class="[&>ul]:my-2 [&>ul]:pl-6 [&>ol]:my-2 [&>ol]:pl-6" data-block-id={props.block.id}>
    <RichText value={props.block.props?.["content"]} locale={props.locale} />
    {props.children}
  </li>
);
