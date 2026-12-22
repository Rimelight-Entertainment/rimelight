import { describe, it, expect } from "vite-plus/test";
import { renderToString } from "@solidjs/web";

import { RLMarquee } from "../src/components/marquee/RLMarquee";
import { cleanHtml } from "./utils/normalize";

function render(fn: () => any): string {
  return cleanHtml(renderToString(fn));
}

function slotTag(html: string, slot: string): string {
  const match = html.match(new RegExp(`<[a-z0-9]+[^>]*data-slot="${slot}"[^>]*>`));
  return match?.[0] ?? "";
}

function attr(tag: string, name: string): string | undefined {
  const match = tag.match(new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s>])`));
  return match ? (match[1] ?? "") : undefined;
}

describe("RLMarquee", () => {
  describe("Structure", () => {
    it("renders one root and hands the children the scroll offset", () => {
      const html = render(() => <RLMarquee>{(ctx) => <span>Item {ctx.offset}</span>}</RLMarquee>);
      expect(slotTag(html, "root")).not.toBe("");
      expect(html).toContain("Item 0");
    });

    it("renders no track: the caller places the items", () => {
      const html = render(() => <RLMarquee>{() => <span>Logo</span>}</RLMarquee>);
      expect(html).not.toContain('data-slot="track"');
    });

    it("honours `as` for the root element", () => {
      expect(render(() => <RLMarquee>{() => "Item"}</RLMarquee>)).toMatch(/^<div/);
      expect(render(() => <RLMarquee as="section">{() => "Item"}</RLMarquee>)).toMatch(/^<section/);
    });

    it("forwards theme to data-theme and merges class onto the root", () => {
      const root = slotTag(
        render(() => <RLMarquee theme="dark" class="custom-marquee" />),
        "root",
      );
      expect(attr(root, "data-theme")).toBe("dark");
      expect(attr(root, "class")).toContain("custom-marquee");
    });
  });

  describe("Cycle", () => {
    it("starts still at offset 0 when no cycle is given", () => {
      const html = render(() => <RLMarquee>{(ctx) => <span>at {ctx.offset}</span>}</RLMarquee>);
      expect(html).toContain("at 0");
    });

    it("does not leak cycle or speed onto the DOM as attributes", () => {
      const root = slotTag(
        render(() => <RLMarquee speed={25} cycle={300} />),
        "root",
      );
      expect(attr(root, "speed")).toBeUndefined();
      expect(attr(root, "cycle")).toBeUndefined();
    });
  });

  describe("Orientation and reverse", () => {
    it("defaults to horizontal and not reversed", () => {
      const root = slotTag(
        render(() => <RLMarquee />),
        "root",
      );
      expect(attr(root, "data-orientation")).toBe("horizontal");
      expect(attr(root, "data-reverse")).toBeUndefined();
    });

    it("applies vertical orientation", () => {
      const root = slotTag(
        render(() => <RLMarquee orientation="vertical" />),
        "root",
      );
      expect(attr(root, "data-orientation")).toBe("vertical");
    });

    it("marks the marquee as reversed when reverse is set", () => {
      const root = slotTag(
        render(() => <RLMarquee reverse />),
        "root",
      );
      expect(attr(root, "data-reverse")).toBe("");
    });

    it("keeps reverse out of the DOM as an attribute value", () => {
      const root = slotTag(
        render(() => <RLMarquee reverse orientation="vertical" />),
        "root",
      );
      expect(attr(root, "data-orientation")).toBe("vertical");
      expect(attr(root, "reverse")).toBeUndefined();
    });
  });

  describe("Pause on hover", () => {
    it("pauses on hover by default", () => {
      const root = slotTag(
        render(() => <RLMarquee />),
        "root",
      );
      expect(attr(root, "data-pause-on-hover")).toBe("");
    });

    it("does not pause on hover when pauseOnHover is false", () => {
      const root = slotTag(
        render(() => <RLMarquee pauseOnHover={false} />),
        "root",
      );
      expect(attr(root, "data-pause-on-hover")).toBeUndefined();
    });
  });
});
