import { createSignal, For } from "solid-js";
import type { JSX } from "@solidjs/web";
import { RLChip } from "@rimelight/ui/components/chip/RLChip.tsx";
import { AUDIT_COLORS, type ComponentAuditDefinition } from "./types";

const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
const VARIANTS = ["solid", "outline", "soft", "subtle"] as const;

export const ChipSandbox = (): JSX.Element => {
  const [size, setSize] = createSignal<(typeof SIZES)[number]>("md");
  const [color, setColor] = createSignal<string>("primary");
  const [variant, setVariant] = createSignal<(typeof VARIANTS)[number]>("soft");
  const [removable, setRemovable] = createSignal(true);
  const [disabled, setDisabled] = createSignal(false);
  const [label, setLabel] = createSignal("Design");

  const pill = (active: boolean) =>
    `px-2 py-0.5 rounded text-xs font-mono transition-colors ${
      active
        ? "bg-primary text-inverted font-bold"
        : "bg-elevated text-muted hover:text-highlighted border border-default"
    }`;

  return (
    <div class="flex flex-col gap-6">
      <div class="p-4 rounded-xl border border-default bg-elevated/20 flex flex-wrap items-center gap-4 text-xs">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-muted mr-1">Size</span>
          <For each={SIZES}>
            {(s) => (
              <button type="button" onClick={() => setSize(s)} class={pill(size() === s)}>
                {s}
              </button>
            )}
          </For>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-muted mr-1">Color</span>
          <For each={AUDIT_COLORS}>
            {(c) => (
              <button type="button" onClick={() => setColor(c)} class={pill(color() === c)}>
                {c}
              </button>
            )}
          </For>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-muted mr-1">Variant</span>
          <For each={VARIANTS}>
            {(v) => (
              <button type="button" onClick={() => setVariant(v)} class={pill(variant() === v)}>
                {v}
              </button>
            )}
          </For>
        </div>
        <div class="flex items-center gap-3">
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={removable()}
              onChange={(e) => setRemovable(e.currentTarget.checked)}
              class="rounded border-default"
            />
            <span class="text-muted">removable</span>
          </label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={disabled()}
              onChange={(e) => setDisabled(e.currentTarget.checked)}
              class="rounded border-default"
            />
            <span class="text-muted">disabled</span>
          </label>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-muted">label</span>
          <input
            type="text"
            value={label()}
            onInput={(e) => setLabel(e.currentTarget.value)}
            class="px-2 py-1 rounded bg-elevated border border-default text-highlighted text-xs w-24"
          />
        </div>
      </div>

      <div class="p-8 rounded-xl border border-default bg-elevated/10 flex flex-wrap items-center justify-center gap-6">
        <RLChip
          label={label()}
          size={size()}
          color={color()}
          variant={variant()}
          removable={removable()}
          disabled={disabled()}
          onRemove={() => setLabel("")}
        />
      </div>
    </div>
  );
};

export const chipAudit: ComponentAuditDefinition = {
  id: "chip",
  name: "Chip",
  category: "Data Display",
  status: "Passed",
  description:
    "A removable tag: a short label the user can remove, such as a selected filter or an entry in InputTags.",
  importPath: "@rimelight/ui/components/chip/RLChip.tsx",
  renderSandbox: () => <ChipSandbox />,
  testScenarios: [
    {
      id: "colors-and-variants",
      title: "Colors and variants",
      description: "Every variant across the built-in palettes.",
      render: () => (
        <div class="flex items-center gap-4 flex-wrap">
          <For each={VARIANTS}>
            {(v) => (
              <For each={AUDIT_COLORS}>
                {(c) => <RLChip label={`${v} ${c}`} variant={v} color={c} />}
              </For>
            )}
          </For>
        </div>
      ),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "Size scale from xs to xl: height, padding and text size.",
      render: () => (
        <div class="flex items-center gap-4 flex-wrap">
          <For each={SIZES}>{(s) => <RLChip label={`Size ${s}`} size={s} />}</For>
        </div>
      ),
    },
    {
      id: "removable",
      title: "Removable",
      description: "A remove button that fires remove; the caller removes the chip.",
      render: () => (
        <div class="flex items-center gap-4 flex-wrap">
          <RLChip label="Design" removable removeLabel="Remove Design" />
          <RLChip label="Urgent" color="error" removable />
          <RLChip label="Locked" disabled removable />
        </div>
      ),
    },
  ],
  checklist: [
    {
      criterion: "Spec parity (Chip)",
      status: "pass",
      notes: "label, color, variant, size, removable, removeLabel, disabled and remove event.",
    },
    {
      criterion: "Full WAI-ARIA compliance",
      status: "pass",
      notes: "The remove button is a named button; the chip root forwards its attributes.",
    },
    {
      criterion: "No inline styles (CSP-safe, UnoCSS only)",
      status: "pass",
      notes: "All styling comes from the Chip theme block.",
    },
  ],
};
