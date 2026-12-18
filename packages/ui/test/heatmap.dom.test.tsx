import { describe, expect, it, vi, afterEach } from "vite-plus/test";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { RLHeatmap } from "../src/components/heatmap/RLHeatmap";
import type { HeatmapWeek } from "../src/components/heatmap/heatmap.types";

const weeks: HeatmapWeek[] = [
  {
    days: [
      { date: "2026-12-01", label: "1", done: true },
      { date: "2026-12-02", label: "2", done: false },
    ],
  },
  {
    days: [{ date: "2026-12-07", label: "7", done: true }],
  },
];

const disposers: Array<() => void> = [];

function mount(fn: () => any): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  disposers.push(render(fn, container));
  flush();
  return container;
}

const cells = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[data-slot="cell"]'));

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

describe("RLHeatmap", () => {
  it("renders one row per week and one cell per day", () => {
    const container = mount(() => <RLHeatmap weeks={weeks} />);
    expect(container.querySelectorAll('[data-slot="row"]').length).toBe(2);
    expect(cells(container).length).toBe(3);
  });

  it("marks done days and names every cell by its date and state", () => {
    const container = mount(() => <RLHeatmap weeks={weeks} />);
    const [first, second, third] = cells(container) as [
      HTMLButtonElement,
      HTMLButtonElement,
      HTMLButtonElement,
    ];
    expect(first["dataset"]["done"]).toBe("true");
    expect(second["dataset"]["done"]).toBe("false");
    expect(first.getAttribute("aria-label")).toBe("2026-12-01: Completed");
    expect(second.getAttribute("aria-label")).toBe("2026-12-02: Not completed");
    expect(third.getAttribute("aria-label")).toBe("2026-12-07: Completed");
  });

  it("reports the pressed day's date through onPicked", () => {
    const onPicked = vi.fn();
    const container = mount(() => <RLHeatmap weeks={weeks} onPicked={onPicked} />);
    (cells(container)[1] as HTMLButtonElement).click();
    flush();
    expect(onPicked).toHaveBeenCalledTimes(1);
    expect(onPicked).toHaveBeenCalledWith("2026-12-02");
  });

  it("renders an empty grid without weeks", () => {
    const container = mount(() => <RLHeatmap />);
    expect(container.querySelector('[data-slot="root"]')).not.toBeNull();
    expect(cells(container).length).toBe(0);
  });
});
