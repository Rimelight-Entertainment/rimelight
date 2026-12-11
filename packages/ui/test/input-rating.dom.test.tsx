import { describe, it, expect, vi, afterEach } from "vite-plus/test";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { render } from "@solidjs/web";
import { RLInputRating } from "../src/components/input-rating/RLInputRating";

const disposers: Array<() => void> = [];

function mountComponent(fn: () => JSX.Element): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  disposers.push(render(fn, container));
  flush();
  return container;
}

const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

describe("RLInputRating — client interaction", () => {
  it("increments with ArrowRight and reports the next value", () => {
    const onUpdateValue = vi.fn();
    const container = mountComponent(() => (
      <RLInputRating value={2} onUpdateValue={onUpdateValue} />
    ));
    press(container.querySelector("[role='slider']")!, "ArrowRight");
    expect(onUpdateValue).toHaveBeenCalledWith(3);
  });

  it("clamps the value at length", () => {
    const onUpdateValue = vi.fn();
    const container = mountComponent(() => (
      <RLInputRating length={4} value={4} onUpdateValue={onUpdateValue} />
    ));
    press(container.querySelector("[role='slider']")!, "ArrowRight");
    expect(onUpdateValue).not.toHaveBeenCalled();
  });

  it("jumps to the bounds with Home and End", () => {
    const onUpdateValue = vi.fn();
    const container = mountComponent(() => (
      <RLInputRating length={5} value={2} onUpdateValue={onUpdateValue} />
    ));
    const slider = container.querySelector("[role='slider']")!;
    press(slider, "End");
    expect(onUpdateValue).toHaveBeenLastCalledWith(5);
    press(slider, "Home");
    expect(onUpdateValue).toHaveBeenLastCalledWith(0);
  });

  it("ignores keys while readonly", () => {
    const onUpdateValue = vi.fn();
    const container = mountComponent(() => (
      <RLInputRating readonly value={2} onUpdateValue={onUpdateValue} />
    ));
    press(container.querySelector("[role='slider']")!, "ArrowRight");
    expect(onUpdateValue).not.toHaveBeenCalled();
  });
});
