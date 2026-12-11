import { Show, type Component } from "solid-js";
import type { RLChipProps } from "./chip.types";
import { RLChipTheme } from "../../themes.generated";
import { RLIcon } from "../icon/RLIcon";
import { uiT } from "../../locale";

const OMIT_KEYS = ["label", "removable", "removeLabel", "disabled", "onRemove"] as const;

export const RLChip: Component<RLChipProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLChipTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const removeName = () => props.removeLabel || uiT("chip.remove");

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      data-disabled={props.disabled ? "" : undefined}
      {...rest}
    >
      <span class={classes().label} data-slot="label" data-part="label">
        {props.label}
        {children()}
      </span>
      <Show when={props.removable}>
        <button
          type="button"
          class={classes().remove}
          data-slot="remove"
          data-part="remove"
          aria-label={removeName()}
          disabled={props.disabled}
          onClick={() => props.onRemove?.()}
        >
          <RLIcon name="x" class={classes().removeIcon} data-slot="remove-icon" data-part="removeIcon" />
        </button>
      </Show>
    </Tag>
  );
};
