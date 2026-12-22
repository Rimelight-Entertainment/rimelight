import { Show, type Component } from "solid-js";
import type { StatusDotProps } from "./status-dot.types";
import { RLStatusDotTheme } from "../../themes.generated";

const OMIT_KEYS = ["tone", "label", "accessibleName"] as const;

// A read-only status indicator: the dot takes the palette `tone`, and the label (when set) is the text a reader hears.
export const RLStatusDot: Component<StatusDotProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLStatusDotTheme.setup(props, {
    omit: OMIT_KEYS,
  });
  // The palette tone is the root's colour class; the dot reads it through the inherited CSS variables.
  const toned = RLStatusDotTheme.use(props, () => ({ color: props.tone ?? "neutral" }));

  return (
    <Tag
      class={toned().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role={props.label ? undefined : "img"}
      aria-label={props.accessibleName || undefined}
      {...rest}
    >
      <span class={classes().dot} data-slot="dot" data-part="dot" aria-hidden="true" />
      <Show when={props.label}>
        <span class={classes().label} data-slot="label" data-part="label">
          {props.label}
        </span>
      </Show>
      {children()}
    </Tag>
  );
};
