import { createMemo, createSignal, Show, type Component } from "solid-js";
import type { RLSwitchProps } from "./switch.types";
import { RLSwitchTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";

export const RLSwitch: Component<RLSwitchProps> = (props) => {
  const [checked, setChecked] = createControllable<boolean>(
    () => props.checked,
    false,
    (next) => props.onUpdateValue?.(next),
  );

  const { Tag, classes, rest, children, theme } = RLSwitchTheme.setup(props, {
    as: "label",
    omit: [
      "onUpdateValue",
      "disabled",
      "name",
      "value",
      "label",
      "onChange",
      "aria-label",
      "aria-labelledby",
      "aria-describedby",
      "description",
      "labelPosition",
    ] as const,
    variants: () => ({ checked: checked() }),
  });

  const hasLabel = createMemo(() => Boolean(props.label || children()));
  const labelFirst = () => props.labelPosition === "start";

  // The input is the focused element; its focus-visible state is set on the thumb.
  const [focusVisible, setFocusVisible] = createSignal(false);

  const handleChange = (event: Event & { currentTarget: HTMLInputElement }) => {
    setChecked(event.currentTarget.checked);
    props.onChange?.(event);
  };

  const labelBlock = () => (
    <Show when={hasLabel() || props.description}>
      <span class={classes().labelGroup} data-slot="label-group">
        <Show when={hasLabel()}>
          <span class={classes().label} data-slot="label">
            <Show when={props.label} fallback={children()}>
              {props.label}
            </Show>
          </span>
        </Show>
        <Show when={props.description}>
          <span class={classes().description} data-slot="description">
            {props.description}
          </span>
        </Show>
      </span>
    </Show>
  );

  return (
    <Tag data-slot="root" data-theme={theme()} class={classes().root} {...rest}>
      {labelFirst() && labelBlock()}
      <input
        type="checkbox"
        class={classes().input}
        data-slot="input"
        checked={checked()}
        disabled={props.disabled}
        name={props.name}
        value={props.value}
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
        aria-describedby={props["aria-describedby"]}
        onChange={handleChange}
        onFocus={(e) => setFocusVisible(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => setFocusVisible(false)}
      />
      <div
        class={classes().track}
        data-slot="track"
        data-checked={checked() ? "" : undefined}
        data-disabled={props.disabled ? "" : undefined}
      >
        <div
          class={classes().thumb}
          data-slot="thumb"
          data-focus-visible={focusVisible() ? "" : undefined}
        />
      </div>
      {!labelFirst() && labelBlock()}
    </Tag>
  );
};
