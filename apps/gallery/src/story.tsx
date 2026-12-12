import type { Component } from "solid-js";
import { For, Show, createMemo, onSettled } from "solid-js";
import { Dynamic, isServer, type JSX } from "@solidjs/web";
import { setCurrentLocale } from "@rimelight/i18n";
import { RLAvatar } from "@rimelight/ui/components/avatar/RLAvatar.tsx";
import { RLAvatarGroup } from "@rimelight/ui/components/avatar-group/RLAvatarGroup.tsx";
import { RLBadge } from "@rimelight/ui/components/badge/RLBadge.tsx";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLChip } from "@rimelight/ui/components/chip/RLChip.tsx";
import { RLIcon } from "@rimelight/ui/components/icon/RLIcon.tsx";
import { RLKbd } from "@rimelight/ui/components/kbd/RLKbd.tsx";
import { RLLabel } from "@rimelight/ui/components/label/RLLabel.tsx";
import { RLLink } from "@rimelight/ui/components/link/RLLink.tsx";
import { RLMeter } from "@rimelight/ui/components/meter/RLMeter.tsx";
import { RLProgress } from "@rimelight/ui/components/progress/RLProgress.tsx";
import { RLSeparator } from "@rimelight/ui/components/separator/RLSeparator.tsx";
import { RLSkeleton } from "@rimelight/ui/components/skeleton/RLSkeleton.tsx";
import { RLSpinner } from "@rimelight/ui/components/spinner/RLSpinner.tsx";
import { RLTooltip } from "@rimelight/ui/components/tooltip/RLTooltip.tsx";
import {
  findRootPath,
  type ComponentNodeSpec,
  type LayoutNodeSpec,
  type NodeSpec,
  type PropValues,
  type StageOptions,
  type StepSpec,
  type VariantSpec,
  STORY_LAYOUT,
  VIEWPORT_WIDTH,
} from "./model.ts";

/**
 * Spec component name to the @rimelight/ui component. A story that names a component
 * missing here renders a visible "not mapped" marker instead of failing the page.
 */
const COMPONENTS: Record<string, Component<any>> = {
  Avatar: RLAvatar,
  AvatarGroup: RLAvatarGroup,
  Badge: RLBadge,
  Button: RLButton,
  Chip: RLChip,
  Icon: RLIcon,
  Kbd: RLKbd,
  Label: RLLabel,
  Link: RLLink,
  Meter: RLMeter,
  Progress: RLProgress,
  Separator: RLSeparator,
  Skeleton: RLSkeleton,
  Spinner: RLSpinner,
  Tooltip: RLTooltip,
};

/** Stands in for a component the registry does not know. The node's `data-node` still marks its place. */
const Unmapped = () => <span class="gallery-unmapped">Component not mapped in the gallery</span>;

interface TreeContext {
  overrides: () => PropValues;
  rootAt: () => string | undefined;
}

interface NodeProps {
  node: NodeSpec;
  /** Node path, dot separated: the `data-node` attribute and the steps' `path`. */
  at: string;
  ctx: TreeContext;
}

/** A slot's nodes as JSX, wrapped under the slot's own path so steps can address them. */
function nodesOf(nodes: NodeSpec[], at: string, ctx: TreeContext): JSX.Element {
  return (
    <For each={nodes}>{(node, i) => <NodeView node={node} at={`${at}.${i()}`} ctx={ctx} />}</For>
  );
}

function ComponentNode(props: NodeProps) {
  const node = () => props.node as ComponentNodeSpec;

  // Slots become `<name>Slot` props (SCHEMA: web prop `leadingSlot`); the default slot is `children`.
  const merged = createMemo<PropValues>(() => {
    const spec = node();
    const values: PropValues = { ...spec.props };
    for (const [name, slot] of Object.entries(spec.slots)) {
      // A slot is a list of nodes, one node, or text (SCHEMA: `slots`).
      if (typeof slot === "string") values[`${name}Slot`] = slot;
      else
        values[`${name}Slot`] = nodesOf(
          Array.isArray(slot) ? slot : [slot],
          `${props.at}/${name}`,
          props.ctx,
        );
    }
    // Children are text or a node list. An empty list is no children at all: an empty fragment would hide the label.
    if (typeof spec.children === "string") {
      if (spec.children !== "") values["children"] = spec.children;
    } else if (spec.children.length > 0) {
      values["children"] = nodesOf(spec.children, props.at, props.ctx);
    }
    if (props.at === props.ctx.rootAt()) Object.assign(values, props.ctx.overrides());
    return values;
  });

  const Comp = () => COMPONENTS[node().component] ?? Unmapped;

  return (
    <div data-node={props.at} data-forced={node().forced[0]} style={{ display: "contents" }}>
      <Dynamic component={Comp()} {...merged()} />
    </div>
  );
}

function LayoutNode(props: NodeProps) {
  const node = () => props.node as LayoutNodeSpec;
  // The caption sits above the layout in a block of its own (Slint: a VerticalLayout around caption and layout).
  return (
    <div data-node={props.at} class="gallery-block">
      <Show when={node().caption}>{(caption) => <p class="gallery-caption">{caption()}</p>}</Show>
      <div class={["gallery-layout", { "is-column": node().layout === "column" }]}>
        <For each={node().children}>
          {(child, i) => <NodeView node={child} at={`${props.at}.${i()}`} ctx={props.ctx} />}
        </For>
      </div>
    </div>
  );
}

function NodeView(props: NodeProps) {
  return (
    <Show
      when={props.node.kind === "layout"}
      fallback={<ComponentNode node={props.node} at={props.at} ctx={props.ctx} />}
    >
      <LayoutNode node={props.node} at={props.at} ctx={props.ctx} />
    </Show>
  );
}

// ---------- client-only behaviour: forced states, afterRender actions, steps ----------

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function firstFocusable(root: Element): HTMLElement | null {
  return root.querySelector<HTMLElement>(FOCUSABLE);
}

function dispatch(target: HTMLElement, type: string, init: EventInit = {}) {
  target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true, ...init }));
}

function runSteps(root: HTMLElement, steps: StepSpec[]) {
  for (const step of steps) {
    const wrapper = root.querySelector<HTMLElement>(`[data-node="${step.path.join(".")}"]`);
    if (!wrapper) continue;
    const target =
      firstFocusable(wrapper) ?? (wrapper.firstElementChild as HTMLElement | null) ?? wrapper;
    switch (step.do) {
      case "focus":
        target.focus();
        break;
      case "hover":
        dispatch(target, "pointerover");
        dispatch(target, "mouseover");
        break;
      case "press":
        for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"])
          dispatch(target, type);
        break;
      case "open":
        target.click();
        break;
    }
    if (step.key) {
      target.dispatchEvent(
        new KeyboardEvent("keydown", { key: step.key, bubbles: true, cancelable: true }),
      );
    }
  }
}

function runAfterRender(root: HTMLElement, action: string) {
  switch (action) {
    case "focusFirstChip":
      firstFocusable(root)?.focus();
      break;
    case "focusSidebar":
      document.querySelector<HTMLElement>("[data-sidebar] button")?.focus();
      break;
    case "openPopover":
      root.querySelector<HTMLElement>("[aria-haspopup], [data-part='trigger']")?.click();
      break;
  }
}

// ---------- the stage ----------

export interface StageProps {
  story: () => { id: string };
  variant: () => VariantSpec;
  options: () => StageOptions;
  overrides: () => PropValues;
}

/**
 * Renders one story variant (or a foundations page's canvas). The canvas carries the
 * story id, variant, theme, locale, viewport, text scale and motion as attributes and
 * styles, and gets `data-hydrated` once hydration has settled on the client.
 */
export function Stage(props: StageProps) {
  let canvas: HTMLElement | undefined;
  const rootAt = createMemo(() => findRootPath(props.variant().tree));
  const ctx: TreeContext = {
    overrides: () => props.overrides(),
    rootAt,
  };

  onSettled(() => {
    if (isServer || !canvas) return;
    const root = canvas;
    root.setAttribute("data-hydrated", "");
    // The ui components mark their parts with data-slot in kebab case. The parity pipeline (README 5.5) reads
    // data-part with the spec's theme slot names in camel case, the same names as the Slint element ids.
    for (const slot of root.querySelectorAll<HTMLElement>("[data-slot]")) {
      const name = slot.getAttribute("data-slot") ?? "";
      slot.setAttribute(
        "data-part",
        name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase()),
      );
    }
    // Forced states (story data, not a component prop): the wrapper's first element is the component under test.
    // focus moves focus; hover sets data-hover, which the themes read as `hover:`. A pressed state (`active`) has no
    // data attribute in the state table (`data-active` is taken by rating and tabs), so the web gallery cannot force it.
    for (const forced of root.querySelectorAll<HTMLElement>("[data-forced]")) {
      const target = forced.firstElementChild as HTMLElement | null;
      if (!target) continue;
      if (forced.dataset["forced"] === "focus") firstFocusable(forced)?.focus();
      if (forced.dataset["forced"] === "hover") target.setAttribute("data-hover", "");
    }
    runAfterRender(root, props.variant().afterRender);
    runSteps(root, props.variant().steps);
  });

  return (
    <div
      ref={(el: HTMLElement) => (canvas = el)}
      class={["gallery-canvas", { "is-reduced-motion": props.options().motion === "reduced" }]}
      data-story={props.story().id}
      data-variant={props.variant().id}
      data-theme={props.options().theme}
      data-motion={props.options().motion}
      data-viewport={props.options().viewport}
      style={{
        // Chrome off is the capture stage: the page is already the viewport, so the canvas fills it.
        width: props.options().chrome ? VIEWPORT_WIDTH[props.options().viewport] : "100%",
        "font-size": `${props.options().scale}%`,
        // The story layout table from the bundle (SCHEMA.md Stories), read by gallery.css.
        "--story-page-padding": `${STORY_LAYOUT.pagePadding}px`,
        "--story-section-gap": `${STORY_LAYOUT.sectionGap}px`,
        "--story-row-gap": `${STORY_LAYOUT.rowGap}px`,
        "--story-column-gap": `${STORY_LAYOUT.columnGap}px`,
        "--story-caption-gap": `${STORY_LAYOUT.captionGap}px`,
        "--story-caption-family": `var(--rl-type-${STORY_LAYOUT.captionType}-font-family)`,
        "--story-caption-size": `var(--rl-type-${STORY_LAYOUT.captionType}-font-size)`,
        "--story-caption-line-height": `var(--rl-type-${STORY_LAYOUT.captionType}-line-height)`,
        "--story-caption-weight": `var(--rl-type-${STORY_LAYOUT.captionType}-font-weight)`,
        "--story-text-family": `var(--rl-type-${STORY_LAYOUT.textType}-font-family)`,
        "--story-text-size": `calc(var(--rl-type-${STORY_LAYOUT.textType}-font-size) * ${props.options().scale / 100})`,
        "--story-text-line-height": `var(--rl-type-${STORY_LAYOUT.textType}-line-height)`,
        "--story-text-weight": `var(--rl-type-${STORY_LAYOUT.textType}-font-weight)`,
        "--story-text-color": `var(--rl-color-${STORY_LAYOUT.textColor.replace(".", "-")})`,
        "--story-caption-color": `var(--rl-color-${STORY_LAYOUT.captionColor.replace(".", "-")})`,
      }}
    >
      <Show when={props.options().locale} keyed>
        {(locale) => {
          // Built-in strings are read when a component renders, so a locale change re-renders the content.
          setCurrentLocale(locale);
          return (
            <div class="gallery-content" lang={locale}>
              <For each={props.variant().tree}>
                {(node, i) => <NodeView node={node} at={String(i())} ctx={ctx} />}
              </For>
            </div>
          );
        }}
      </Show>
    </div>
  );
}
