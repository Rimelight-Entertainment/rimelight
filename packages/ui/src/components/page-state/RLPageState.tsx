import type { Component } from "solid-js";
import type { PageStateProps } from "./page-state.types";
import { RLPageStateTheme } from "../../themes.generated";

const OMIT_KEYS = [
  "state",
  "icon",
  "loadingText",
  "emptyTitle",
  "emptyDescription",
  "errorTitle",
  "errorDescription",
  "errorDetails",
  "retryLabel",
  "onRetry",
] as const;

// The root only: the part layout of PageState is not written yet, so every other prop is accepted and left unused.
export const RLPageState: Component<PageStateProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLPageStateTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
