import { Show } from "solid-js";
import { type JSX } from "@solidjs/web";
import type { RLTableCellProps } from "./table.types";
import { RLTableTheme } from "../../themes.generated";

/** One cell of a row: text that elides, and optional controls after it (Slint TableCell). */
export const RLTableCell = (props: RLTableCellProps): JSX.Element => {
  const { Tag, classes, rest, children } = RLTableTheme.setup(props, {
    as: "div",
    omit: ["text", "header"],
  });

  return (
    <Tag data-part="TableCell" class={classes().cell} {...rest}>
      <Show when={props.text}>
        <span class={(props.header ?? false) ? classes().cellHeader : classes().cellText}>
          {props.text}
        </span>
      </Show>
      {children()}
    </Tag>
  );
};
