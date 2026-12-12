import { describe, it, expect } from "vite-plus/test";

import { RLChip } from "../src/components/chip/RLChip";
import { renderSolid } from "./utils/normalize";

describe("RLChip", () => {
  describe("Structure & Polymorphism", () => {
    it("renders root and label with the label prop", () => {
      const html = renderSolid(RLChip, { label: "Design" });
      expect(html).toContain('data-slot="root"');
      expect(html).toContain('data-part="root"');
      expect(html).toContain('data-part="label"');
      expect(html).toContain("Design");
    });

    it("renders the root as the element given by the as prop", () => {
      const span = renderSolid(RLChip, { as: "span", label: "Child" });
      expect(span).toMatch(/^<span/);
    });

    it("attaches data-theme when provided", () => {
      const html = renderSolid(RLChip, { theme: "dark", label: "Target" });
      expect(html).toContain('data-theme="dark"');
    });
  });

  describe("Removable", () => {
    it("renders no remove button by default", () => {
      const html = renderSolid(RLChip, { label: "Plain" });
      expect(html).not.toContain('data-part="remove"');
    });

    it("renders a named remove button when removable", () => {
      const html = renderSolid(RLChip, {
        label: "Design",
        removable: true,
        removeLabel: "Remove Design",
      });
      expect(html).toContain('data-part="remove"');
      expect(html).toContain('aria-label="Remove Design"');
    });

    it("uses the locale remove string when removeLabel is unset", () => {
      const html = renderSolid(RLChip, { label: "Design", removable: true });
      expect(html).toContain('aria-label="Remove"');
    });

    it("disables the remove button when disabled", () => {
      const html = renderSolid(RLChip, { label: "Design", removable: true, disabled: true });
      expect(html).toMatch(/<button[^>]*disabled/);
    });
  });

  describe("Custom UI & Classes", () => {
    it("merges the class prop onto the root", () => {
      const html = renderSolid(RLChip, { class: "custom-chip-root", label: "Target" });
      expect(html).toContain("custom-chip-root");
    });

    it("applies ui overrides to root and label", () => {
      const html = renderSolid(RLChip, {
        label: "Target",
        ui: { root: "custom-ui-root", label: "custom-ui-label" },
      });
      expect(html).toContain("custom-ui-root");
      expect(html).toContain("custom-ui-label");
    });
  });
});
