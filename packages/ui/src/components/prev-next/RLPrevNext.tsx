import type { Component } from "solid-js";
import type { PrevNextProps } from "./prev-next.types";
import { RLPrevNextTheme } from "../../themes.generated";

// The root only: the part layout of PrevNext is not written yet, so every other prop is accepted and left unused.
export const RLPrevNext: Component<PrevNextProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLPrevNextTheme.setup(props);
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
