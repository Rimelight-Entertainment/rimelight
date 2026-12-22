import { Show, type Component } from "solid-js";
import type { ProgressRingProps } from "./progress-ring.types";
import { RLProgressRingTheme } from "../../themes.generated";

const OMIT_KEYS = ["value", "colour", "centreText", "accessibleName"] as const;

// A ring with an arc from the top, clockwise, for one fraction of a goal. The arc is the arc slot's border, masked to the fraction.
export const RLProgressRing: Component<ProgressRingProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLProgressRingTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const fraction = () => Math.min(1, Math.max(0, props.value ?? 0));
  const degrees = () => fraction() * 360;

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="progressbar"
      aria-label={props.accessibleName || undefined}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraction() * 100)}
      {...rest}
    >
      <span class={classes().track} data-slot="track" data-part="track" aria-hidden="true" />
      <span
        class={classes().arc}
        data-slot="arc"
        data-part="arc"
        aria-hidden="true"
        style={{ "--rl-arc-colour": props.colour ?? "", "--rl-arc-deg": `${degrees()}deg` }}
      />
      <Show when={props.centreText}>
        <span class={classes().centre} data-slot="centre" data-part="centre">
          {props.centreText}
        </span>
      </Show>
      {children()}
    </Tag>
  );
};
