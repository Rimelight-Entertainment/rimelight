import { describe, it, expect, afterEach } from "vite-plus/test";
import { createSignal, flush, For } from "solid-js";
import { render } from "@solidjs/web";
import { RLMarquee } from "../src/components/marquee/RLMarquee";

const disposers: Array<() => void> = [];

function mount(fn: () => any): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  disposers.push(render(fn, container));
  flush();
  return container;
}

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

function trackText(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll("[data-slot=track]"), (track) =>
    Array.from(track.children, (item) => item.textContent).join(","),
  );
}

describe("RLMarquee client mount", () => {
  it("fills both tracks with their own nodes", () => {
    const c = mount(() => (
      <RLMarquee>
        <span>Solid</span>
        <span>Vite</span>
      </RLMarquee>
    ));
    expect(trackText(c)).toEqual(["Solid,Vite", "Solid,Vite"]);
  });

  it("keeps both tracks filled when the list changes", () => {
    const [items, setItems] = createSignal(["Solid"]);
    const c = mount(() => (
      <RLMarquee>
        <For each={items()}>{(item) => <span>{item}</span>}</For>
      </RLMarquee>
    ));
    expect(trackText(c)).toEqual(["Solid", "Solid"]);

    setItems(["Solid", "Vite"]);
    flush();
    expect(trackText(c)).toEqual(["Solid,Vite", "Solid,Vite"]);
  });
});
