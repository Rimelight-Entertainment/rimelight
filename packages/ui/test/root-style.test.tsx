import { describe, it, expect } from "vite-plus/test";
import { RLStickySurface } from "../src/components/sticky-surface/RLStickySurface";
import { RLMarquee } from "../src/components/marquee/RLMarquee";
import { renderSolid } from "./utils/normalize";

describe("root elements own their runtime styling", () => {
  it("sticky surface sets its offset and z-index variables", () => {
    const html = renderSolid(RLStickySurface, {
      offsetTop: 12,
      zIndex: 20,
      children: () => <span>Content</span>,
    });

    expect(html).toContain("--rl-sticky-top:12px");
    expect(html).toContain("--rl-sticky-z:20");
  });

  it("marquee renders its root with the items it is given", () => {
    const html = renderSolid(RLMarquee, {
      children: () => <span>Item</span>,
    });

    expect(html).toContain('data-slot="root"');
    expect(html).toContain("Item");
  });
});
