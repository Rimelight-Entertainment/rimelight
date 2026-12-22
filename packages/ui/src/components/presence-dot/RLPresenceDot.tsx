import type { Component } from "solid-js";
import type { PresenceDotProps } from "./presence-dot.types";
import { RLPresenceDotTheme } from "../../themes.generated";

const OMIT_KEYS = ["presence", "accessibleName"] as const;

// The colour comes from the theme's `presence` variant; `none` hides the dot.
export const RLPresenceDot: Component<PresenceDotProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLPresenceDotTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  const named = () => (props.presence ?? "online") !== "none";

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      data-presence={props.presence ?? "online"}
      role={named() && props.accessibleName ? "img" : undefined}
      aria-label={props.accessibleName || undefined}
      {...rest}
    >
      {children()}
    </Tag>
  );
};
