// Unit tests for scripts/lint-utilities.ts. Run from packages/design: vp test run scripts/lint-utilities.test.ts
import { describe, expect, it } from "vite-plus/test";
import {
  classify,
  classifyToken,
  extractClassStrings,
  lintThemes,
  loadSpec,
  splitModifiers,
  stringValues,
  themeEntries,
} from "./lint-utilities.ts";

const spec = loadSpec();
const statusOf = (token: string): string => classifyToken(token, spec).status;

describe("splitModifiers", () => {
  it("keeps bracketed and parenthesised colons inside one modifier", () => {
    expect(splitModifiers("[&:not(:first-child)]:-ms-px")).toEqual({
      modifiers: ["[&:not(:first-child)]"],
      utility: "-ms-px",
    });
  });

  it("splits a chain of modifiers", () => {
    expect(splitModifiers("sm:hover:bg-primary")).toEqual({
      modifiers: ["sm", "hover"],
      utility: "bg-primary",
    });
  });
});

describe("classify: shared utilities", () => {
  it("accepts spacing, sizing, colour roles, palettes and type styles", () => {
    const tokens = classify(
      "p-4 px-2 -mt-px w-full size-5 bg-surface-raised text-ink border-default bg-primary-500 text-body font-medium",
      spec,
    );
    expect(tokens.map((t) => t.status)).toEqual(Array(tokens.length).fill("shared"));
  });

  it("accepts shared state, viewport and important modifiers", () => {
    expect(statusOf("hover:bg-primary")).toBe("shared");
    expect(statusOf("focus-visible:outline-primary")).toBe("shared");
    expect(statusOf("md:hidden")).toBe("shared");
    expect(statusOf("group-hover:text-ink")).toBe("shared");
    expect(statusOf("first:rounded-s-none")).toBe("shared");
    expect(statusOf("hidden!")).toBe("shared");
  });

  it("accepts every named state, chained and under the group marker", () => {
    for (const token of [
      "checked:block",
      "open:block",
      "closed:block",
      "unselected:bg-ink",
      "hover:unselected:bg-ink",
      "active-item:text-ink",
      "inactive:opacity-0",
      "current:text-ink",
      "today:font-semibold",
      "outside-month:text-muted",
      "disabled:opacity-50",
      "invalid:ring-error",
      "selected:bg-primary",
      "expanded:bg-muted",
      "rtl:ms-auto",
      "empty:hidden",
      "first:rounded-s-none",
      "middle:border-x-0",
      "last:border-e-0",
      "grouped:rounded-none",
      "even:bg-muted/25",
      "drop-top:text-primary",
      "group-checked:block",
      "group-disabled:opacity-50",
      "group-collapsed:w-12",
      "group-open:rotate-180",
      "group-highlighted:text-ink",
      "dark:bg-surface-raised",
      "motion-reduce:transition-none",
    ]) {
      expect(statusOf(token), token).toBe("shared");
    }
  });

  it("keeps a state's unit of meaning: a state that is not in the vocabulary is not shared", () => {
    expect(statusOf("data-[state=open]:block")).toBe("web-only");
    expect(statusOf("aria-selected:bg-primary")).toBe("web-only");
    expect(statusOf("aria-disabled:opacity-50")).toBe("web-only");
    expect(statusOf("group-data-[state=checked]:block")).toBe("web-only");
    expect(statusOf("group-data-[collapsed]:w-12")).toBe("web-only");
    expect(statusOf("group-hover/handle:text-ink")).toBe("web-only");
    expect(statusOf("group-focus-within:text-ink")).toBe("shared");
  });

  it("resolves intents and tone utilities", () => {
    expect(statusOf("bg-default")).toBe("shared");
    expect(statusOf("bg-tone/50")).toBe("shared");
    expect(statusOf("text-tone-hover")).toBe("unresolved");
  });
});

describe("classify: web-only", () => {
  it("marks has, not, peer, group-data and arbitrary selector modifiers as web-only", () => {
    expect(statusOf("has-[img]:p-2")).toBe("web-only");
    expect(statusOf("not-only:first:rounded-e-none")).toBe("web-only");
    expect(statusOf("peer-checked:block")).toBe("web-only");
    expect(statusOf("group-data-[state=open]:rotate-180")).toBe("web-only");
    expect(statusOf("[&:not(:first-child)]:-ms-px")).toBe("web-only");
    expect(statusOf("[&[data-today]]:text-ink")).toBe("web-only");
    expect(statusOf("after:absolute")).toBe("web-only");
    expect(statusOf("data-[orientation=vertical]:flex")).toBe("web-only");
  });

  it("marks the rewritten forms as web-only until they are converted", () => {
    expect(statusOf("max-lg:hidden")).toBe("web-only");
    expect(statusOf("motion-safe:animate-spin")).toBe("web-only");
    expect(statusOf("first-of-type:rounded-s-none")).toBe("web-only");
    expect(statusOf("backdrop:bg-ink/50")).toBe("web-only");
    expect(statusOf("placeholder:text-faint")).toBe("web-only");
    expect(statusOf("[[data-theme=dark]_&]:block")).toBe("web-only");
  });

  it("marks web-only structure utilities as web-only", () => {
    expect(statusOf("relative")).toBe("web-only");
    expect(statusOf("top-0")).toBe("web-only");
    expect(statusOf("inset-x-0")).toBe("web-only");
    expect(statusOf("grid-cols-3")).toBe("web-only");
    expect(statusOf("object-cover")).toBe("web-only");
    expect(statusOf("select-none")).toBe("web-only");
    expect(statusOf("will-change-transform")).toBe("web-only");
    expect(statusOf("flex-wrap")).toBe("web-only");
    expect(statusOf("order-first")).toBe("web-only");
  });

  it("marks web-only arbitrary values as web-only", () => {
    expect(statusOf("w-[2rem]")).toBe("web-only");
    expect(statusOf("bg-[rgb(0,0,0)]")).toBe("web-only");
    expect(statusOf("h-[var(--rl-size)]")).toBe("web-only");
    expect(statusOf("grid-cols-[1fr_auto]")).toBe("web-only");
  });
});

describe("classify: unresolved", () => {
  it("flags legacy intents, retired roles and palettes", () => {
    for (const token of [
      "text-highlighted",
      "bg-toned",
      "border-inverted",
      "bg-card",
      "bg-surface",
      "bg-danger",
      "bg-grand-tale-500",
      "bg-neutral-850",
    ]) {
      expect(statusOf(token), token).toBe("unresolved");
    }
  });

  it("flags values with no token and measured gaps", () => {
    expect(statusOf("gap-md")).toBe("unresolved");
    expect(statusOf("py-lg")).toBe("unresolved");
    expect(statusOf("list-none")).toBe("web-only");
    expect(statusOf("ms-auto")).toBe("shared");
    expect(statusOf("text-on-scrim")).toBe("shared");
    expect(statusOf("border-b")).toBe("unresolved");
  });

  it("flags unknown modifiers and unknown utilities with the reason", () => {
    expect(statusOf("bogus:block")).toBe("unresolved");
    expect(statusOf("unchecked-x:block")).toBe("unresolved");
    expect(statusOf("aria-expanded:block")).toBe("web-only");
    expect(statusOf("tabular-nums")).toBe("web-only");
    const [result] = classify("text-highlighted", spec);
    expect(result?.reason).toMatch(/legacy-intent/);
  });

  it("rejects the prefix form of important", () => {
    expect(statusOf("!hidden")).toBe("unresolved");
  });
});

describe("classify: arbitrary values", () => {
  it("accepts shared lengths, hex colours and unitless numbers", () => {
    expect(statusOf("w-[12px]")).toBe("arbitrary-ok");
    expect(statusOf("bg-[#fff]")).toBe("arbitrary-ok");
    expect(statusOf("bg-[#ff000080]/50")).toBe("arbitrary-ok");
    expect(statusOf("z-[10]")).toBe("arbitrary-ok");
    expect(statusOf("mt-[-3px]")).toBe("arbitrary-ok");
  });

  it("rejects an arbitrary value that no utility of the prefix accepts", () => {
    expect(statusOf("bg-[12px]")).toBe("arbitrary-bad");
    expect(statusOf("bg-[1.5]")).toBe("arbitrary-bad");
    expect(statusOf("stroke-[1.5]")).toBe("arbitrary-ok");
    expect(statusOf("stroke-2")).toBe("shared");
    expect(statusOf("origin-center")).toBe("shared");
    expect(statusOf("-z-1")).toBe("shared");
    expect(statusOf("leading-6")).toBe("shared");
    expect(statusOf("max-w-(--rl-container)")).toBe("web-only");
    expect(statusOf("decoration-dotted")).toBe("web-only");
    expect(statusOf("appearance-none")).toBe("web-only");
    expect(statusOf("max-lg:invisible")).toBe("web-only");
    expect(statusOf("text-tone-base")).toBe("shared");
  });
});

describe("classify: flipped to shared, and token-backed sizes", () => {
  it("shares the structural and typographic utilities with a Slint meaning", () => {
    for (const u of [
      "tracking-wide",
      "text-balance",
      "text-pretty",
      "text-wrap",
      "text-nowrap",
      "break-words",
      "break-all",
      "whitespace-nowrap",
      "italic",
      "not-italic",
      "underline",
      "no-underline",
      "line-through",
      "line-clamp-2",
      "overflow-x-hidden",
      "overflow-y-auto",
      "basis-full",
      "basis-4",
      "stroke-tone",
      "fill-ink",
    ]) {
      expect(statusOf(u), u).toBe("shared");
    }
  });

  it("keeps overflow-auto and the fill keyword web-only", () => {
    expect(statusOf("overflow-auto")).toBe("web-only");
    expect(statusOf("fill-none")).toBe("web-only");
  });

  it("reads token-backed control sizes and the header height as shared utilities", () => {
    expect(statusOf("h-control-md")).toBe("shared");
    expect(statusOf("min-h-control-xs")).toBe("shared");
    expect(statusOf("min-w-control-xl")).toBe("shared");
    expect(statusOf("size-control-lg")).toBe("shared");
    expect(statusOf("h-header")).toBe("shared");
    expect(statusOf("pt-header")).toBe("shared");
  });

  it("classifies the parenthesised CSS-variable form as web-only", () => {
    expect(statusOf("max-w-(--rl-container)")).toBe("web-only");
    expect(statusOf("top-(--rl-header-height)")).toBe("web-only");
    expect(statusOf("md:max-w-(--rl-container)")).toBe("web-only");
  });
});

describe("classify: theme entries and the theme report", () => {
  it("reads base, variant and compound class strings with their locations", () => {
    const entries = themeEntries({
      base: { root: "p-2 text-ink", label: "text-highlighted" },
      variants: { size: { sm: { root: "p-1" } }, color: "auto" },
      compoundVariants: [{ color: "neutral", class: { root: "bg-card" } }],
    });
    expect(entries).toEqual([
      { location: "base.root", text: "p-2 text-ink" },
      { location: "base.label", text: "text-highlighted" },
      { location: "variants.size.sm.root", text: "p-1" },
      { location: "compound[0].class.root", text: "bg-card" },
    ]);
  });

  it("lints the spec theme blocks and counts every status", () => {
    const summaries = lintThemes(spec);
    expect(summaries.length).toBeGreaterThan(100);
    const accordion = summaries.find((s) => s.component === "Accordion");
    expect(accordion).toBeDefined();
    expect(accordion?.counts.unresolved).toBe(0);
    expect(accordion?.findings.some((f) => f.status === "unresolved")).toBe(false);
  });
});

describe("source extraction", () => {
  it("extracts ui values, class attributes and class directives on RL components only", () => {
    const text = `
      <RLButton
        ui={{
          root: "bg-danger text-ink",
          label: cond ? "p-2" : "p-4",
          "data-[state=open]": "block",
        }}
        class="px-2"
        class:text-ink={on}
      />
      <div class="bg-danger" />`;
    const values = extractClassStrings(text).map((h) => [h.component, h.attr, h.value]);
    expect(values).toEqual([
      ["RLButton", "ui", "bg-danger text-ink"],
      ["RLButton", "ui", "p-2"],
      ["RLButton", "ui", "p-4"],
      ["RLButton", "ui", "block"],
      ["RLButton", "class", "px-2"],
      ["RLButton", "class:", "text-ink"],
    ]);
  });

  it("reports the line of the attribute", () => {
    const hits = extractClassStrings('<RLCard\n  class="p-2"\n/>');
    expect(hits[0]?.line).toBe(2);
  });

  it("skips object keys and comments in expressions", () => {
    expect(stringValues('{ root: "p-1" /* "no" */ }')).toEqual(["p-1"]);
  });

  it("reads template literal text and drops interpolations", () => {
    expect(stringValues("`p-1 ${x} text-ink`")).toEqual(["p-1   text-ink"]);
  });
});
