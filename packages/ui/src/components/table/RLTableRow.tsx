import { type JSX } from "@solidjs/web";
import type { RLTableRowProps } from "./table.types";
import { RLTableTheme } from "../../themes.generated";

/** One table row as composed parts: its cells are the children, laid out in a row (Slint TableRow). */
export const RLTableRow = (props: RLTableRowProps): JSX.Element => {
  const { Tag, classes, rest, children } = RLTableTheme.setup(props, {
    as: "div",
    omit: ["divider"],
  });
  const rowClass = () =>
    (props.divider ?? true) ? [classes().row, classes().rowDivider].join(" ") : classes().row;

  return (
    <Tag data-part="TableRow" class={rowClass()} {...rest}>
      {children()}
    </Tag>
  );
};
