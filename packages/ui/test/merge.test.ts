import { describe, expect, it } from "vite-plus/test";
import { mergeClasses, utilityGroup } from "../src/merge";
import { cx } from "../src/resolver";

describe("web merge (spec/utilities.json)", () => {
  it("p overrides px and pt earlier in the string", () => {
    expect(mergeClasses("px-2 p-4")).toBe("p-4");
    expect(mergeClasses("pt-1 p-4")).toBe("p-4");
  });

  it("a later px does not remove an earlier p", () => {
    expect(mergeClasses("p-4 px-2")).toBe("p-4 px-2");
  });

  it("rounded overrides rounded-t earlier in the string", () => {
    expect(mergeClasses("rounded-t-md rounded-md")).toBe("rounded-md");
    expect(mergeClasses("rounded-md rounded-t-none")).toBe("rounded-md rounded-t-none");
  });

  it("hover:bg-x and bg-y do not conflict (different conflict keys)", () => {
    expect(mergeClasses("hover:bg-primary-500 bg-neutral-50")).toBe(
      "hover:bg-primary-500 bg-neutral-50",
    );
    expect(mergeClasses("bg-neutral-50 hover:bg-primary-500")).toBe(
      "bg-neutral-50 hover:bg-primary-500",
    );
  });

  it("the same modifier chain conflicts", () => {
    expect(mergeClasses("hover:bg-primary-500 hover:bg-neutral-50")).toBe("hover:bg-neutral-50");
  });

  it("a later utility of the same group wins", () => {
    expect(mergeClasses("p-2 p-4")).toBe("p-4");
    expect(mergeClasses("bg-primary-500 bg-secondary-500")).toBe("bg-secondary-500");
  });

  // `!` is a suffix (`p-2!`), as presetWind4 writes it. The prefix form is not part of the language.
  it("an important utility keeps its own key, so it is not removed by a plain one", () => {
    expect(mergeClasses("p-2! p-4")).toBe("p-2! p-4");
    expect(mergeClasses("p-4 p-2!")).toBe("p-4 p-2!");
  });

  it("two important utilities of one group: the later wins", () => {
    expect(mergeClasses("p-2! p-4!")).toBe("p-4!");
  });

  it("the prefix form is not the language, so it passes through", () => {
    expect(mergeClasses("!p-2 p-4")).toBe("!p-2 p-4");
  });

  it("arbitrary lengths merge by group", () => {
    expect(mergeClasses("w-[336px] w-full")).toBe("w-full");
    expect(mergeClasses("px-[10px] p-4")).toBe("p-4");
    expect(mergeClasses("p-[12px] px-2")).toBe("p-[12px] px-2");
  });

  it("insets are per side: top-0 and bottom-0 do not conflict, inset overrides the sides", () => {
    expect(mergeClasses("top-0 bottom-0")).toBe("top-0 bottom-0");
    expect(mergeClasses("top-2 inset-0")).toBe("inset-0");
    expect(mergeClasses("inset-0 top-2")).toBe("inset-0 top-2");
  });

  it("size sets both axes; a later width keeps the height from size", () => {
    expect(mergeClasses("size-4 w-2")).toBe("size-4 w-2");
    expect(mergeClasses("w-2 size-4")).toBe("size-4");
  });

  it("the animation name and its enter properties compose, they do not replace each other", () => {
    expect(mergeClasses("animate-in slide-in-from-top-4 fade-in-0")).toBe(
      "animate-in slide-in-from-top-4 fade-in-0",
    );
    expect(mergeClasses("animate-in animate-out")).toBe("animate-out");
  });

  it("arbitrary values take the group their kind names: colour, size or spacing", () => {
    expect(mergeClasses("text-[var(--rl-text)] text-sm")).toBe("text-[var(--rl-text)] text-sm");
    expect(mergeClasses("text-[8px] text-muted")).toBe("text-[8px] text-muted");
    expect(mergeClasses("text-[var(--rl-text)] text-[var(--rl-ring)]")).toBe(
      "text-[var(--rl-ring)]",
    );
    expect(utilityGroup("text-[8px]")).toBe("text-size");
    expect(utilityGroup("text-[var(--rl-text)]")).toBe("text-color");
    expect(utilityGroup("text-[#fff]")).toBe("text-color");
  });

  it("unknown utilities pass through unchanged, in place, without removing others", () => {
    expect(mergeClasses("foo p-2 bar foo")).toBe("foo p-2 bar foo");
    expect(mergeClasses("foo p-2 p-4")).toBe("foo p-4");
  });

  it("collapses whitespace and keeps modifier chains intact", () => {
    expect(mergeClasses("  [&:not(:first-child)]:p-2   [&:not(:first-child)]:p-4 ")).toBe(
      "[&:not(:first-child)]:p-4",
    );
  });

  // Hook and marker classes (group, peer, rl-*, container) produce no style, so they never conflict: a later marker
  // must not remove an earlier one (the Toast root lost its `group` this way).
  it("marker classes never conflict with each other", () => {
    expect(mergeClasses("group pointer-events-auto group")).toBe("group pointer-events-auto group");
    expect(mergeClasses("peer rl-toast group/item peer container")).toBe(
      "peer rl-toast group/item peer container",
    );
    expect(utilityGroup("group")).toBeUndefined();
    expect(utilityGroup("rl-toast")).toBeUndefined();
  });

  it("classifies groups from the spec families", () => {
    expect(utilityGroup("p-4")).toBe("padding");
    expect(utilityGroup("mt-px")).toBe("margin-top");
    expect(utilityGroup("text-sm")).toBe("text-size");
    expect(utilityGroup("text-body")).toBe("text-style");
    expect(utilityGroup("text-muted")).toBe("text-color");
    expect(utilityGroup("bg-primary-500/10")).toBe("bg-color");
    expect(utilityGroup("bg-tone-hover")).toBe("bg-color");
    expect(utilityGroup("nonsense-class")).toBeUndefined();
  });
});

describe("cx", () => {
  it("joins and merges, so the later utility wins", () => {
    expect(cx("p-2", undefined, ["px-4", { "p-4": true }])).toBe("p-4");
  });

  it("keeps a class string that has no conflicts", () => {
    expect(cx("font-medium", "", "inline-flex")).toBe("font-medium inline-flex");
  });
});
