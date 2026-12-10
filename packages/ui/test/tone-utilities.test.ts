import { describe, expect, it } from "vite-plus/test";
import { createGenerator } from "unocss";
import { rimelightUiPreset } from "../src/preset";
import { PALETTES } from "../src/constants/palettes";

const uno = await createGenerator({ presets: [rimelightUiPreset()] });

// Declarations of every rule, in order. The selector is dropped, so a tone class and its bracket form compare equal.
// Sorted: UnoCSS orders rules by its rule index, which differs between a shortcut and its expansion.
const bodies = (css: string): string[] =>
  [...css.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!).toSorted();

const PAIRS: Array<[tone: string, bracket: string]> = [
  ["bg-tone", "bg-[var(--rl-bg)]"],
  ["bg-tone-hover", "bg-[var(--rl-bg-hover)]"],
  ["text-tone", "text-[var(--rl-text)]"],
  ["border-tone", "border-[var(--rl-border)]"],
  ["ring-tone", "ring-[var(--rl-ring)]"],
  ["outline-tone", "outline-[var(--rl-ring)]"],
  ["text-tone-base", "text-[var(--rl-bg)]"],
  ["fill-tone", "fill-[var(--rl-bg)]"],
  ["stroke-tone", "stroke-[var(--rl-bg)]"],
  ["text-tone-base/40", "text-[var(--rl-bg)]/40"],
  ["aria-current:text-tone-base", "aria-current:text-[var(--rl-bg)]"],
  ["bg-tone/10", "bg-[var(--rl-bg)]/10"],
  ["bg-tone-hover/25", "bg-[var(--rl-bg-hover)]/25"],
  ["text-tone/50", "text-[var(--rl-text)]/50"],
  ["border-tone/75", "border-[var(--rl-border)]/75"],
  ["ring-tone/20", "ring-[var(--rl-ring)]/20"],
  ["hover:bg-tone-hover", "hover:bg-[var(--rl-bg-hover)]"],
  ["focus-visible:outline-tone", "focus-visible:outline-[var(--rl-ring)]"],
];

describe("tone utilities", () => {
  for (const palette of Object.keys(PALETTES)) {
    it(`${palette}: tone classes generate the same CSS as the bracket forms`, async () => {
      for (const [tone, bracket] of PAIRS) {
        const a = await uno.generate(`rl-color-${palette} ${tone}`, { preflights: false });
        const b = await uno.generate(`rl-color-${palette} ${bracket}`, { preflights: false });
        expect(bodies(a.css), `${tone} vs ${bracket}`).toEqual(bodies(b.css));
      }
    });
  }

  it("rl-color sets the shade variables each tone reads", async () => {
    const { css } = await uno.generate("rl-color-primary", { preflights: false });
    expect(css).toContain("--rl-bg:var(--rl-primary-500)");
    expect(css).toContain("--rl-bg-hover:var(--rl-primary-600)");
    expect(css).toContain("--rl-text:var(--rl-primary-600)");
  });

  it("the tone utility emits its declaration, not an unmatched class", async () => {
    const { css } = await uno.generate("bg-tone", { preflights: false });
    expect(css).toContain("background-color:var(--rl-bg)");
  });
});
