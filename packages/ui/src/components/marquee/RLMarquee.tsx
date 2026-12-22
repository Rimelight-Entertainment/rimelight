import { createEffect, createSignal, onCleanup, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { RLMarqueeProps } from "./marquee.types";
import { RLMarqueeTheme } from "../../themes.generated";

const OMIT_KEYS = ["reverse", "speed", "pauseOnHover", "cycle", "style"] as const;

export const RLMarquee: Component<RLMarqueeProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLMarqueeTheme.setup(props, { omit: OMIT_KEYS });

  // The scroll offset of the items, in px: x for horizontal, y for vertical. The caller places its items with it.
  const [offset, setOffset] = createSignal(0);
  const [hovered, setHovered] = createSignal(false);

  // One frame's step per animation frame, while the marquee runs. It wraps every `cycle`, so the copies of the items join up.
  createEffect(
    () => ({
      cycle: props.cycle ?? 0,
      speed: props.speed ?? 40,
      reverse: props.reverse === true,
      paused: (props.pauseOnHover ?? true) && hovered(),
    }),
    (state) => {
      const { cycle, speed, reverse, paused } = state;
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
      if (reduced || cycle <= 0 || speed <= 0 || paused) return;

      let last = performance.now();
      let frame = 0;
      const tick = (now: number) => {
        const step = (cycle * (now - last)) / (speed * 1000);
        last = now;
        setOffset((current) => {
          if (reverse) {
            const next = current + step;
            return next >= 0 ? next - cycle : next;
          }
          const next = current - step;
          return next <= -cycle ? next + cycle : next;
        });
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      onCleanup(() => cancelAnimationFrame(frame));
    },
  );

  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      data-orientation={props.orientation ?? "horizontal"}
      data-reverse={props.reverse === true ? "" : undefined}
      data-pause-on-hover={(props.pauseOnHover ?? true) ? "" : undefined}
      class={classes().root}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      {...rest}
    >
      {typeof children() === "function"
        ? (children() as (ctx: { offset: number }) => JSX.Element)({ offset: offset() })
        : children()}
    </Tag>
  );
};
