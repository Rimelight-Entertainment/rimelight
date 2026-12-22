import { describe, it, expect } from "vite-plus/test";
import { renderToString } from "@solidjs/web";
import { RLListbox } from "../src/components/listbox/RLListbox";
import { cleanHtml } from "./utils/normalize";

function render(fn: () => any): string {
  return cleanHtml(renderToString(fn));
}

const items = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta", description: "Second", disabled: true },
];

describe("RLListbox", () => {
  it("renders one option row per item, with its label", () => {
    const html = render(() => <RLListbox items={items} />);
    expect(html).toContain('data-slot="root"');
    expect(html.match(/role="option"/g)?.length).toBe(2);
    expect(html).toContain("Alpha");
    expect(html).toContain("Second");
  });

  it("marks the rows in value as selected", () => {
    const html = render(() => <RLListbox items={items} value={["a"]} />);
    expect(html).toMatch(/data-value="a"[^>]*aria-selected="true"/);
    expect(html).toMatch(/data-value="b"[^>]*aria-selected="false"/);
  });

  it("marks a disabled row", () => {
    const html = render(() => <RLListbox items={items} />);
    expect(html).toMatch(/data-value="b"[^>]*aria-disabled="true"/);
  });

  it("renders the root as the as prop element", () => {
    const html = render(() => <RLListbox as="ul" />);
    expect(html.startsWith("<ul")).toBe(true);
  });

  it("forwards extra attributes to the root", () => {
    const html = render(() => <RLListbox id="listbox-1" />);
    expect(html).toContain('id="listbox-1"');
  });

  it("draws the rows itself with itemsSlot, receiving the items, value and select", () => {
    const html = render(() => (
      <RLListbox
        items={items}
        value={["a"]}
        itemsSlot={(ctx) => (
          <div>
            {ctx.items.map((item) => (
              <span data-testid="custom-row">
                {item.label}:{String(ctx.value.includes(item.value ?? ""))}
              </span>
            ))}
          </div>
        )}
      />
    ));

    expect(html).toContain("Alpha:true");
    expect(html).toContain("Beta:false");
    expect(html).not.toContain('data-slot="label"');
  });
});
