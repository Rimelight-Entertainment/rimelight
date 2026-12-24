import { describe, expect, it } from "vite-plus/test";
import { blockRenderers } from "#content/renderers";
import registry from "../src/space/content/registry/blocks.json";

// `registry/blocks.json` is a copy of the rimelight-rs file (the Rust crate is the source).
describe("block registry JSON", () => {
  it("lists exactly the block types the website renders", () => {
    expect(registry.blocks.map((block) => block.type).sort()).toEqual(
      Object.keys(blockRenderers).sort(),
    );
  });
});
