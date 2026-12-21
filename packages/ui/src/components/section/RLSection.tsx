import type { Component } from "solid-js";
import type { SectionProps } from "./section.types";
import { RLSectionTheme } from "../../themes.generated";

const OMIT_KEYS = ["title", "description"] as const;

// The root only: the part layout of Section is not written yet, so every other prop is accepted and left unused.
export const RLSection: Component<SectionProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLSectionTheme.setup(props, { omit: OMIT_KEYS });
  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      {children()}
    </Tag>
  );
};
