import type { Component } from "solid-js";
import type { RLAspectRatioProps } from "./aspect-ratio.types";
import { RLAspectRatioTheme } from "../../themes.generated";

const OMIT_KEYS = ["ratio"] as const;

export const RLAspectRatio: Component<RLAspectRatioProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLAspectRatioTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const safeRatio = () => {
    const value = props.ratio ?? 1;
    return Number.isFinite(value) && value > 0 ? value : 1;
  };

  const spacerHeight = () => (1 / safeRatio()) * 100;

  const inner = () => (
    <>
      <svg
        viewBox={`0 0 100 ${spacerHeight()}`}
        class={classes().spacer}
        data-slot="spacer"
        aria-hidden="true"
      />
      <div class={classes().content} data-slot="content">
        <div class={classes().media} data-slot="media">
          {children()}
        </div>
      </div>
    </>
  );

  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      class={classes().root}
      data-ratio={safeRatio()}
      {...rest}
    >
      {inner()}
    </Tag>
  );
};
