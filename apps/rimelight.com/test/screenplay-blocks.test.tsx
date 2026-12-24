import { afterEach, describe, expect, it } from "vite-plus/test";
import { render } from "@solidjs/web";
import { DialogueBlock } from "#content/renderers/DialogueBlock";
import { SceneBlock } from "#content/renderers/SceneBlock";
import { ScriptBlock } from "#content/renderers/ScriptBlock";
import type { BaseBlock } from "#content/types/blocks";
import registry from "../src/space/content/registry/blocks.json";

const definition = (type: string) => registry.blocks.find((block) => block.type === type);

let dispose: (() => void) | undefined;
let host: HTMLElement | undefined;

function mount(view: () => any): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  dispose = render(view, host);
  return host;
}

afterEach(() => {
  dispose?.();
  host?.remove();
});

describe("screenplay block hierarchy", () => {
  it("allows scenes only in scripts, and dialogue only in scenes", () => {
    expect(definition("ScriptBlock")?.children).toEqual(["SceneBlock"]);
    expect(definition("ScriptBlock")?.parents).toBeNull();
    expect(definition("SceneBlock")?.parents).toEqual(["ScriptBlock"]);
    expect(definition("SceneBlock")?.children).toHaveLength(3);
    expect(definition("SceneBlock")?.children).toEqual(
      expect.arrayContaining(["CalloutBlock", "DialogueBlock", "ParagraphBlock"]),
    );
    expect(definition("DialogueBlock")?.parents).toEqual(["SceneBlock"]);
    expect(definition("DialogueBlock")?.children).toBeNull();
  });
});

describe("screenplay rendering", () => {
  it("renders the script title, synopsis, characters, plots and stinger", () => {
    const block: BaseBlock = {
      id: "s",
      type: "ScriptBlock",
      props: {
        title: "Pilot",
        synopsis: "A cold open",
        characters: ["Ada", "Ben"],
        aPlot: "The heist",
        bPlot: "The romance",
        cPlot: "",
        stinger: "A knock at the door",
      },
    };
    const text = mount(() => <ScriptBlock block={block} />).textContent ?? "";
    expect(text).toContain("Pilot");
    expect(text).toContain("A cold open");
    expect(text).toContain("Ada");
    expect(text).toContain("Ben");
    expect(text).toContain("A Plot");
    expect(text).toContain("The heist");
    expect(text).toContain("B Plot");
    expect(text).not.toContain("C Plot");
    expect(text).toContain("Stinger: A knock at the door");
  });

  it("omits the plot grid and stinger when a script has none", () => {
    const block: BaseBlock = {
      id: "s",
      type: "ScriptBlock",
      props: { title: "Bare", synopsis: "", characters: [] },
    };
    const text = mount(() => <ScriptBlock block={block} />).textContent ?? "";
    expect(text).toContain("Bare");
    expect(text).not.toContain("Plot");
    expect(text).not.toContain("Stinger");
  });

  it("builds the scene heading from setting, location and time of day", () => {
    const block: BaseBlock = {
      id: "sc",
      type: "SceneBlock",
      props: {
        location: "Kitchen",
        setting: "INTERIOR",
        timeOfDay: "NIGHT",
        transition: "CUT_TO",
        description: [{ type: "text", text: "Dishes everywhere." }],
      },
    };
    const text = mount(() => <SceneBlock block={block} locale="en" />).textContent ?? "";
    expect(text).toContain("INT.");
    expect(text).toContain("Kitchen");
    expect(text).toContain("- Night");
    expect(text).toContain("CUT TO");
    expect(text).toContain("Dishes everywhere.");
  });

  it("hides the transition for NONE and the setting for OTHER", () => {
    const block: BaseBlock = {
      id: "sc",
      type: "SceneBlock",
      props: {
        location: "Void",
        setting: "OTHER",
        timeOfDay: "OTHER",
        transition: "NONE",
        description: [],
      },
    };
    const text = mount(() => <SceneBlock block={block} />).textContent ?? "";
    expect(text).toContain("Void");
    expect(text).not.toContain("INT.");
    expect(text).not.toContain("EXT.");
    expect(text).not.toContain("Other");
    expect(text).not.toContain("NONE");
  });

  it("links a speaker that is a mention to their character page", () => {
    const block: BaseBlock = {
      id: "d",
      type: "DialogueBlock",
      props: {
        character: [
          { type: "mention", entryId: "c1", collection: "character", slug: "ada", title: "Ada" },
        ],
        parenthetical: "whispering",
        line: [{ type: "text", text: "Don't move." }],
      },
    };
    const el = mount(() => <DialogueBlock block={block} locale="en" />);
    const speaker = el.querySelector('a[data-collection="character"]');
    expect(speaker?.textContent).toBe("Ada");
    expect(speaker?.getAttribute("href")).toBe("/character/ada");
    expect(el.textContent).toContain("(whispering)");
    expect(el.textContent).toContain("Don't move.");
  });

  it("shows a speaker without a page as plain text, not a link", () => {
    const block: BaseBlock = {
      id: "d",
      type: "DialogueBlock",
      props: { character: [{ type: "text", text: "Dockhand" }], line: [] },
    };
    const el = mount(() => <DialogueBlock block={block} locale="en" />);
    expect(el.textContent).toContain("Dockhand");
    expect(el.querySelector("a")).toBeNull();
  });

  it("still reads speakers stored as a plain string from before mentions", () => {
    const block: BaseBlock = {
      id: "d",
      type: "DialogueBlock",
      props: { character: "Old Name", line: [] },
    };
    const el = mount(() => <DialogueBlock block={block} locale="en" />);
    expect(el.textContent).toContain("Old Name");
  });
});
