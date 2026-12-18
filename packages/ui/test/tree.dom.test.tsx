import { describe, expect, it, vi, afterEach } from "vite-plus/test";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { RLTree } from "../src/components/tree/RLTree";
import type { TreeItem } from "../src/components/tree/tree.types";

const items: TreeItem[] = [
  {
    id: "docs",
    label: "Docs",
    icon: "i-lucide-folder",
    children: [{ id: "intro", label: "Intro" }],
  },
  { id: "locked", label: "Locked", disabled: true },
];

const disposers: Array<() => void> = [];

function mount(fn: () => any): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  disposers.push(render(fn, container));
  flush();
  return container;
}

function click(el: HTMLElement | null | undefined): void {
  el?.click();
  flush();
}

const rowFor = (container: HTMLElement, label: string) =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-slot="row"]')).find(
    (row) => row.querySelector('[data-slot="text"]')?.textContent === label,
  );

const labelButton = (container: HTMLElement, label: string) =>
  rowFor(container, label)?.querySelector<HTMLButtonElement>('[data-slot="label"]');

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

describe("RLTree", () => {
  it("reports the clicked item id through onUpdateValue", () => {
    const onUpdateValue = vi.fn();
    const container = mount(() => <RLTree items={items} onUpdateValue={onUpdateValue} />);

    click(labelButton(container, "Docs"));

    expect(onUpdateValue).toHaveBeenCalledWith("docs");
  });

  it("does not select a disabled item", () => {
    const onUpdateValue = vi.fn();
    const container = mount(() => <RLTree items={items} onUpdateValue={onUpdateValue} />);

    expect(rowFor(container, "Locked")?.hasAttribute("data-disabled")).toBe(true);
    expect(labelButton(container, "Locked")?.disabled).toBe(true);
    click(labelButton(container, "Locked"));

    expect(onUpdateValue).not.toHaveBeenCalled();
  });

  it("reports expansion changes through onUpdateExpanded when the toggle is clicked", () => {
    const onUpdateExpanded = vi.fn();
    const container = mount(() => <RLTree items={items} onUpdateExpanded={onUpdateExpanded} />);
    const toggle = rowFor(container, "Docs")?.querySelector<HTMLButtonElement>(
      '[data-slot="toggle"]',
    );

    click(toggle);

    expect(onUpdateExpanded).toHaveBeenCalledWith(["docs"]);
  });
});

describe("RLTree multiple selection and trailing actions", () => {
  it("reports the node and its modifiers on a press when multiple is on", () => {
    const onPick = vi.fn();
    const container = mount(() => <RLTree items={items} multiple onPick={onPick} />);

    click(labelButton(container, "Docs"));

    expect(onPick).toHaveBeenCalledWith("docs", false, false);
  });

  it("does not report a disabled node on multiple selection", () => {
    const onPick = vi.fn();
    const container = mount(() => <RLTree items={items} multiple onPick={onPick} />);

    click(labelButton(container, "Locked"));

    expect(onPick).not.toHaveBeenCalled();
  });

  it("fires onAction for a row with a trailing action", () => {
    const onAction = vi.fn();
    const container = mount(() => (
      <RLTree items={[{ id: "pin", label: "Pinned", action: true }]} onAction={onAction} />
    ));
    const action = container.querySelector<HTMLElement>('[data-slot="action"]');

    click(action);

    expect(onAction).toHaveBeenCalledWith("pin");
  });

  it("draws headers and hints as text with no treeitem", () => {
    const container = mount(() => (
      <RLTree
        items={[
          { id: "h", label: "Drives", kind: "header" },
          { id: "n", label: "Hint text", kind: "hint" },
          { id: "docs", label: "Docs" },
        ]}
      />
    ));

    expect(container.querySelectorAll('[role="treeitem"]')).toHaveLength(1);
    expect(container.querySelector('[data-slot="header"]')?.textContent).toBe("Drives");
    expect(container.querySelector('[data-slot="hint"]')?.textContent).toBe("Hint text");
  });
});

describe("RLTree avatar and detail", () => {
  it("draws an avatar before the label and a detail note at the right edge", () => {
    const container = mount(() => (
      <RLTree
        items={[
          {
            id: "ana",
            label: "Ana Lima",
            avatar: true,
            avatarText: "AL",
            detail: "Lead · 2 reports",
          },
          { id: "open", label: "Open seat", avatar: false },
        ]}
      />
    ));

    const ana = rowFor(container, "Ana Lima");
    expect(ana?.querySelector('[data-slot="avatar"]')).not.toBeNull();
    expect(ana?.querySelector('[data-slot="detail"]')?.textContent).toBe("Lead · 2 reports");
    expect(rowFor(container, "Open seat")?.querySelector('[data-slot="avatar"]')).toBeNull();
    expect(rowFor(container, "Open seat")?.querySelector('[data-slot="detail"]')).toBeNull();
  });
});
