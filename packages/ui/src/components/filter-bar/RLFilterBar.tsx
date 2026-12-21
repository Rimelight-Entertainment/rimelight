import type { Component } from "solid-js";
import type { FilterBarProps } from "./filter-bar.types";
import { RLFilterBarTheme } from "../../themes.generated";

const OMIT_KEYS = [
  "chips",
  "query",
  "searchLabel",
  "placeholder",
  "clearAllLabel",
  "onQueryChanged",
  "onChipRemoved",
  "onCleared",
] as const;

// The root only: the part layout of FilterBar is not written yet, so every other prop is accepted and left unused.
export const RLFilterBar: Component<FilterBarProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLFilterBarTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
