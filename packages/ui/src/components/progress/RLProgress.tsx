import type { Component } from "solid-js";
import { createMemo } from "solid-js";
import type { RLProgressProps } from "./progress.types";
import { RLProgressTheme } from "../../themes.generated";
import { resolveProgress } from "./progress.helpers";

const OMIT_KEYS = ["value", "max", "ariaLabel", "indeterminate"] as const;

export const RLProgress: Component<RLProgressProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLProgressTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const progress = createMemo(() => resolveProgress(props.value, props.max));

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      role="progressbar"
      aria-label={props.ariaLabel}
      aria-valuemin={0}
      aria-valuemax={progress().max}
      aria-valuenow={props.indeterminate ? undefined : progress().value}
      {...rest}
    >
      <div
        class={classes().indicator}
        style={{ "--rl-progress": props.indeterminate ? "30%" : `${progress().percent}%` }}
        data-indeterminate={props.indeterminate ? "" : undefined}
        data-slot="indicator"
        data-part="indicator"
      />
      {children()}
    </Tag>
  );
};
