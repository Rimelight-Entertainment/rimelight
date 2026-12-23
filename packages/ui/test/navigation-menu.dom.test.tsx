import { describe, it, expect, afterEach } from "vite-plus/test";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { RLNavigationMenu } from "../src/components/navigation-menu/RLNavigationMenu";

const disposers: Array<() => void> = [];

function mount(fn: () => any): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  disposers.push(render(fn, container));
  flush();
  return container;
}

function click(el: HTMLElement | null): void {
  el?.click();
  flush();
}

function trigger(root: HTMLElement): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>("[data-nav-trigger]");
}

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

const items = [
  { label: "Home", href: "/" },
  { id: "docs", label: "Docs", panel: "docs" },
  { label: "Guide", href: "/docs/guide", description: "Read it", parent: "docs" },
];

describe("RLNavigationMenu", () => {
  it("renders plain items as links and items with children as triggers", () => {
    const root = mount(() => <RLNavigationMenu items={items} />);
    expect(root.querySelector("a[data-slot='link']")?.getAttribute("href")).toBe("/");
    expect(trigger(root)?.textContent).toContain("Docs");
    expect(trigger(root)?.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens the item's panel when its trigger is clicked and closes it on a second click", () => {
    const root = mount(() => <RLNavigationMenu items={items} />);
    click(trigger(root));
    expect(trigger(root)?.getAttribute("aria-expanded")).toBe("true");
    expect(root.querySelector("[data-nav-viewport-content]")?.hasAttribute("data-open")).toBe(true);
    click(trigger(root));
    expect(trigger(root)?.getAttribute("aria-expanded")).toBe("false");
  });

  it("draws the panel of an item that has a panel key with panelSlot", () => {
    const root = mount(() => (
      <RLNavigationMenu items={items} panelSlot={() => <span>Docs panel</span>} />
    ));
    expect(root.textContent).toContain("Docs panel");
  });

  it("keeps the built-in links for items without a panel key", () => {
    const root = mount(() => (
      <RLNavigationMenu
        items={[
          { id: "docs", label: "Docs" },
          { label: "Guide", parent: "docs" },
        ]}
        panelSlot={() => <span>Generic panel</span>}
      />
    ));
    expect(root.textContent).toContain("Guide");
    expect(root.textContent).not.toContain("Generic panel");
  });

  it("renders the default panel links for children when no panel renderer exists", () => {
    const root = mount(() => (
      <RLNavigationMenu
        items={[
          { id: "docs", label: "Docs" },
          { label: "Guide", href: "/g", parent: "docs" },
        ]}
      />
    ));
    expect(root.querySelector("[data-slot='panel'] a")?.getAttribute("href")).toBe("/g");
  });

  it("renders vertical items as closed accordions until their trigger opens them", () => {
    const root = mount(() => <RLNavigationMenu items={items} orientation="vertical" />);
    expect(root.querySelector("[data-nav-viewport-wrapper]")).toBeNull();
    expect(root.querySelector("[data-nav-content]")?.hasAttribute("data-open")).toBe(false);
    click(trigger(root));
    expect(root.querySelector("[data-nav-content]")?.hasAttribute("data-open")).toBe(true);
  });
});
