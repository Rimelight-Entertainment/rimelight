import type { RLSliderProps } from "./slider.types";
import { RLSliderTheme } from "../../themes.generated";
import { createMemo, createSignal, Show, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createControllable } from "../../controllable";

export const RLSlider: Component<RLSliderProps> = (props) => {
  const min = () => props.min ?? 0;
  const max = () => props.max ?? 100;
  const step = () => props.step ?? 1;

  // `controlled`: the caller owns value through a binding. The slider always reads props.value and never writes it.
  const [value, setValue] = createControllable<number>(
    () => (props.controlled ? (props.value ?? min()) : props.value),
    min(),
    (next) => props.onUpdateValue?.(next),
  );

  const { Tag, classes, rest, theme } = RLSliderTheme.setup(props, {
    omit: [
      "value",
      "onUpdateValue",
      "min",
      "max",
      "step",
      "name",
      "disabled",
      "aria-label",
      "aria-labelledby",
      "aria-describedby",
      "showRange",
      "rangeStart",
      "rangeEnd",
      "rangeColor",
      "controlled",
    ] as const,
  });

  const toPercent = (v: number) => {
    const mn = min();
    const mx = max();
    return Math.min(100, Math.max(0, ((v - mn) / (mx - mn)) * 100));
  };

  const percentage = createMemo(() => toPercent(value()));

  // The band runs from rangeStart to rangeEnd along the track, in percent of the track.
  const bandStart = createMemo(() => toPercent(props.rangeStart ?? 0));
  const bandEnd = createMemo(() => toPercent(props.rangeEnd ?? 100));
  // The band's position, size and colour are CSS variables, read by the band theme.
  const bandSize = () => Math.max(0, bandEnd() - bandStart());

  const handleInput: JSX.EventHandler<HTMLInputElement, InputEvent> = (e) => {
    const num = parseFloat(e.currentTarget.value);
    if (!isNaN(num)) setValue(num);
  };

  // The input is the focused element; its focus-visible state is set on the thumb it drives.
  const [focusVisible, setFocusVisible] = createSignal(false);
  // The thumb has pointer-events none, so its own :hover never fires. It mirrors the control's hover as data-hover.
  const [hovered, setHovered] = createSignal(false);
  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      data-orientation={props.orientation ?? "horizontal"}
      data-disabled={props.disabled ? "" : undefined}
      class={classes().root}
      style={{ "--rl-slider-percent": `${percentage()}%` }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      {...rest}
    >
      <div class={classes().track} data-slot="track">
        <div class={classes().range} data-slot="range" />
        <Show when={props.showRange}>
          <div
            class={classes().band}
            data-slot="band"
            style={{
              "--rl-band-start": `${bandStart()}%`,
              "--rl-band-size": `${bandSize()}%`,
              "--rl-band-color": props.rangeColor ?? "",
            }}
          />
        </Show>
      </div>

      <input
        type="range"
        min={min()}
        max={max()}
        step={step()}
        value={value()}
        name={props.name}
        disabled={props.disabled}
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
        aria-describedby={props["aria-describedby"]}
        class={classes().input}
        data-slot="input"
        onInput={handleInput}
        onFocus={(e) => setFocusVisible(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => setFocusVisible(false)}
      />

      <div
        class={classes().thumb}
        data-slot="thumb"
        aria-hidden="true"
        data-focus-visible={focusVisible() ? "" : undefined}
        data-hover={hovered() ? "" : undefined}
      />
    </Tag>
  );
};
