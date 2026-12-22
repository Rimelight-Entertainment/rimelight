import { describe, it, expect } from "vite-plus/test";

import { RLFieldGroup } from "../src/components/field-group/RLFieldGroup";
import { renderToString } from "@solidjs/web";
import { cleanHtml } from "./utils/normalize";

function render(fn: () => any): string {
  return cleanHtml(renderToString(fn));
}

const items = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma", disabled: true },
];

describe("RLFieldGroup", () => {
  describe("Items", () => {
    it("renders one button per item, in order", () => {
      const html = render(() => <RLFieldGroup items={items} />);

      expect(html.indexOf("Alpha")).toBeGreaterThan(-1);
      expect(html.indexOf("Alpha")).toBeLessThan(html.indexOf("Beta"));
      expect(html.indexOf("Beta")).toBeLessThan(html.indexOf("Gamma"));
      expect(html.match(/data-slot="item"/g)?.length).toBe(3);
    });

    it("marks the item matching value as active", () => {
      const html = render(() => <RLFieldGroup items={items} value="b" />);

      expect(html).toMatch(/data-value="b"[^>]*data-active/);
      expect(html).not.toMatch(/data-value="a"[^>]*data-active/);
    });

    it("marks the first and last items for the joined edges", () => {
      const html = render(() => <RLFieldGroup items={items} />);

      expect(html).toMatch(/data-value="a"[^>]*data-first/);
      expect(html).toMatch(/data-value="c"[^>]*data-last/);
    });

    it("disables an item that is disabled", () => {
      const html = render(() => <RLFieldGroup items={items} />);

      const item = html.match(/<button[^>]*data-value="c"[^>]*>/)?.[0] ?? "";
      expect(item).toMatch(/\sdisabled[\s>]/);
    });

    it("renders no item buttons without items", () => {
      const html = render(() => <RLFieldGroup />);

      expect(html).not.toContain('data-slot="item"');
    });
  });
});
