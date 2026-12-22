import { describe, it, expect } from "vite-plus/test";
import { renderToString } from "@solidjs/web";
import {
  RLSplitter,
  inferFallbackTotalPx,
  resolveConstraintPx,
  resolveValuePx,
} from "../src/components/splitter/RLSplitter";
import type { SplitterContentContext } from "../src/components/splitter/splitter.types";
import { cleanHtml } from "./utils/normalize";
import { mountComponent } from "./utils/browser-render";

function render(fn: () => any): string {
  return cleanHtml(renderToString(fn));
}

function slotTag(html: string, slot: string): string {
  const match = html.match(new RegExp(`<[a-z0-9-]+[^>]*data-slot="${slot}"[^>]*>`));
  return match?.[0] ?? "";
}

function attr(tag: string, name: string): string | undefined {
  return tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
}

describe("RLSplitter Component Test Suite", () => {
  describe("Exports", () => {
    it("exports RLSplitter component from package index", () => {
      expect(RLSplitter).toBeDefined();
    });
  });

  // The Splitter places no content. These draw each panel's layout values, as a caller would.
  const panels =
    (...labels: string[]) =>
    (ctx: SplitterContentContext) =>
      labels.map((label, index) => (
        <div
          data-test-panel={index}
          data-size={ctx.percentages[index]}
          data-collapsed={ctx.collapsed[index] ? "" : undefined}
        >
          {label}
        </div>
      ));

  const sizes = (container: Element) =>
    Array.from(container.querySelectorAll("[data-test-panel]"), (panel) =>
      Math.round(Number(panel.getAttribute("data-size"))),
    );

  describe("Structure, Anatomy & Slots", () => {
    it("renders root, handle, handle-control, intersection and the caller's content", () => {
      const html = render(() => (
        <RLSplitter
          value={["30%", "70%"]}
          panels={[{ min: "20%" }, { min: "30%" }]}
          contentSlot={panels("Sidebar", "Content")}
        />
      ));

      expect(html).toMatch(/^<div/);
      const root = slotTag(html, "root");
      expect(root).not.toBe("");
      expect(root).toContain("data-resizable-root");
      expect(slotTag(html, "handle")).not.toBe("");
      expect(slotTag(html, "handle-control")).not.toBe("");
      expect(slotTag(html, "intersection")).not.toBe("");
      expect(html).toContain("data-edge-start");
      expect(html).toContain("data-edge-end");
      expect(html).toContain("Sidebar");
      expect(html).toContain("Content");
    });

    it("renders polymorphic root element via as prop", () => {
      const html = render(() => <RLSplitter as="section" panels={[{}, {}]} />);
      expect(html).toMatch(/^<section/);
    });

    it("puts the panel constraints on the handle", () => {
      const html = render(() => (
        <RLSplitter value={["32%", "68%"]} panels={[{ min: "25%", max: "45%" }, { min: "35%" }]} />
      ));
      const handle = slotTag(html, "handle");
      expect(attr(handle, "aria-valuenow")).toBe("32");
      expect(attr(handle, "aria-valuemin")).toBe("25");
      expect(attr(handle, "aria-valuemax")).toBe("45");
    });
  });

  describe("Sizing & Normalization", () => {
    it("reports percentage values to the content slot", () => {
      const container = mountComponent(() => (
        <RLSplitter value={["30%", "70%"]} panels={[{}, {}]} contentSlot={panels("A", "B")} />
      ));
      expect(sizes(container)).toEqual([30, 70]);
    });

    it("normalizes pixel value array and clamps to min and max constraints", () => {
      const container = mountComponent(() => (
        <RLSplitter
          value={[100, 700]}
          panels={[{ min: 200 }, { min: 150 }]}
          contentSlot={panels("Logs", "Output")}
        />
      ));
      // 100 clamped up to 200 out of 800 total => 25% and 75%
      expect(sizes(container)).toEqual([25, 75]);
    });

    it("supports multi-column layouts with 3 or more panels", () => {
      const container = mountComponent(() => (
        <RLSplitter
          value={["20%", "35%", "45%"]}
          panels={[{ min: "15%" }, { min: "25%" }, { min: "30%" }]}
          contentSlot={panels("Mailboxes", "Threads", "Reading Pane")}
        />
      ));
      expect(sizes(container)).toEqual([20, 35, 45]);
      expect(container.querySelectorAll('[data-slot="handle"]').length).toBe(2);
    });

    it("resolves constraints and values across pixels, ratios, and percentages", () => {
      expect(resolveConstraintPx("25%", 800, 0)).toBe(200);
      expect(resolveConstraintPx(150, 800, 0)).toBe(150);
      expect(resolveConstraintPx(1, 800, 1)).toBe(800);
      expect(resolveConstraintPx(0, 800, 0)).toBe(0);
      expect(resolveValuePx("35%", 800)).toBe(280);
      expect(resolveValuePx(280, 800)).toBe(280);
      expect(inferFallbackTotalPx([280, 520], false)).toBe(800);
    });
  });

  describe("Collapsible Panels & Handle Action", () => {
    it("marks collapsed panels and collapse handles", () => {
      const container = mountComponent(() => (
        <RLSplitter
          value={["25%", "75%"]}
          action="collapse"
          panels={[{ collapsible: true, collapsibleMin: 56, collapsed: true }, { min: "30%" }]}
          contentSlot={panels("Sidebar", "Workspace")}
        />
      ));

      const firstPanel = container.querySelector('[data-test-panel="0"]');
      const handle = container.querySelector('[data-slot="handle"]');
      expect(firstPanel?.hasAttribute("data-collapsed")).toBe(true);
      expect(handle?.hasAttribute("data-collapse")).toBe(true);
      expect(handle?.hasAttribute("data-collapsed")).toBe(true);
    });
  });

  describe("Orientation, Intersection & Disabled State", () => {
    it("renders vertical orientation with horizontal aria-orientation on separator", () => {
      const html = render(() => <RLSplitter orientation="vertical" panels={[{}, {}]} />);

      const root = slotTag(html, "root");
      const handle = slotTag(html, "handle");
      expect(attr(root, "data-orientation")).toBe("vertical");
      expect(attr(handle, "aria-orientation")).toBe("horizontal");
    });

    it("enables intersection targets when intersection prop is set", () => {
      const container = mountComponent(() => <RLSplitter intersection={true} panels={[{}, {}]} />);
      const startTarget = container.querySelector("[data-edge-start]");
      const endTarget = container.querySelector("[data-edge-end]");
      expect(startTarget).not.toBeNull();
      expect(endTarget).not.toBeNull();
      expect(startTarget?.hasAttribute("data-intersecting")).toBe(true);
    });

    it("locks handles when disabled is true or adjacent panel has resizable={false}", () => {
      const disabledHtml = render(() => <RLSplitter disabled={true} panels={[{}, {}]} />);
      expect(slotTag(disabledHtml, "root")).toContain("data-disabled");
      expect(attr(slotTag(disabledHtml, "handle"), "tabindex")).toBe("-1");
      expect(attr(slotTag(disabledHtml, "handle"), "aria-disabled")).toBe("true");

      const lockedHtml = render(() => <RLSplitter panels={[{ resizable: false }, {}]} />);
      expect(attr(slotTag(lockedHtml, "handle"), "tabindex")).toBe("-1");
      expect(attr(slotTag(lockedHtml, "handle"), "aria-disabled")).toBe("true");
    });
  });

  describe("Custom UI & Translations", () => {
    it("applies custom class, ui slot overrides, and translations", () => {
      const html = render(() => (
        <RLSplitter
          class="custom-root"
          ui={{ handle: "custom-handle", handleControl: "custom-control" }}
          translations={{ resize: "Custom resize label" }}
          panels={[{}, {}]}
        />
      ));

      expect(slotTag(html, "root")).toContain("custom-root");
      expect(slotTag(html, "handle")).toContain("custom-handle");
      expect(slotTag(html, "handle-control")).toContain("custom-control");
      expect(attr(slotTag(html, "handle"), "aria-label")).toBe("Custom resize label");
    });
  });
});
