import type { Component } from "solid-js";
import { createMemo, createSignal, onSettled, Show } from "solid-js";
import type { RLScrollToTopProps } from "./scroll-to-top.types";
import { RLScrollToTopTheme } from "../../themes.generated";
import {
  DEFAULT_PROGRESS_WIDTH,
  DEFAULT_THRESHOLD,
  scrollToTop,
  trackScroll,
} from "./scroll-to-top.helpers";
import { RLButton } from "../button/RLButton";
import { RLIcon } from "../icon/RLIcon";
import { uiT } from "../../locale";

const OMIT_KEYS = [
  "progressWidth",
  "threshold",
  "hasProgress",
  "scrollTop",
  "scrollRange",
  "onToTop",
] as const;

export const RLScrollToTop: Component<RLScrollToTopProps> = (props) => {
  const { Tag, classes, rest, theme, children } = RLScrollToTopTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const [isVisible, setIsVisible] = createSignal(false);
  const [scrollPercentage, setScrollPercentage] = createSignal(0);

  onSettled(() =>
    trackScroll(props.threshold ?? DEFAULT_THRESHOLD, (state) => {
      setIsVisible(state.isVisible);
      setScrollPercentage(state.scrollPercentage);
    }),
  );

  // A range set by the app (scrollTop over scrollRange) wins; otherwise the window is read.
  const appTracked = () => (props.scrollRange ?? 0) > 0;
  const visible = () =>
    appTracked() ? (props.scrollTop ?? 0) > (props.threshold ?? DEFAULT_THRESHOLD) : isVisible();
  const percentage = () =>
    appTracked()
      ? Math.min(100, Math.max(0, ((props.scrollTop ?? 0) / (props.scrollRange ?? 1)) * 100))
      : scrollPercentage();

  const color = createMemo(() => props.color ?? "primary");
  const borderPx = createMemo(() => `${(props.progressWidth ?? DEFAULT_PROGRESS_WIDTH) * 0.5}px`);
  const sweep = createMemo(() => `${(percentage() / 100) * 360}deg`);

  const handleToTop = () => {
    scrollToTop();
    props.onToTop?.();
  };

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-visible={visible() ? "" : undefined}
      data-theme={theme()}
      {...rest}
    >
      <RLButton
        variant="unstyled"
        shape="bare"
        class={classes().button}
        aria-label={uiT("scroll-to-top.label")}
        data-slot="button"
        data-scroll-to-top-button
        onClick={handleToTop}
      >
        <div
          class={classes().progressBase}
          data-slot="progress-base"
          style={{
            "--rl-stt-border": borderPx(),
            "--rl-stt-track": `var(--rl-${color()}-900)`,
            "--rl-stt-gauge": `conic-gradient(from 0deg, var(--rl-${color()}-500) ${sweep()}, transparent ${sweep()})`,
            "--rl-stt-mask": `radial-gradient(circle closest-side, transparent calc(100% - ${borderPx()}), black calc(100% - ${borderPx()}))`,
          }}
        >
          <div class={classes().track} data-slot="track" />
          <Show when={props.hasProgress !== false}>
            <div class={classes().progress} data-slot="progress" data-gauge-progress />
          </Show>
          <div class={classes().iconContainer} data-slot="icon-container">
            <Show
              when={children()}
              fallback={<RLIcon name="arrow-up" class={classes().icon} data-slot="icon" />}
            >
              {children()}
            </Show>
          </div>
        </div>
      </RLButton>
    </Tag>
  );
};
