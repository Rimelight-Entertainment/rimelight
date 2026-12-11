import { describe, it, expect, vi, afterEach } from "vite-plus/test";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import { RLStepper } from "../src/components/stepper/RLStepper";

const steps = [
  { title: "Account" },
  { title: "Billing", content: "Pay here" },
  { title: "Review", content: "Check everything" },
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

function triggersOf(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>('[data-slot="trigger"]'));
}

function statesOf(container: HTMLElement): (string | null)[] {
  return Array.from(container.querySelectorAll('[data-slot="item"]')).map((item) =>
    item.hasAttribute("data-completed")
      ? "completed"
      : item.hasAttribute("data-current")
        ? "active"
        : "inactive",
  );
}

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

describe("RLStepper", () => {
  it("moves back to an earlier step and reports it", () => {
    const onUpdateValue = vi.fn();
    const onPrev = vi.fn();
    const [v, setV] = createSignal<string | number>(1);
    const container = mount(() => (
      <RLStepper
        items={steps}
        value={v()}
        onUpdateValue={(n) => {
          onUpdateValue(n);
          setV(n);
        }}
        onPrev={onPrev}
      />
    ));

    click(triggersOf(container)[0]);

    expect(onUpdateValue).toHaveBeenCalledWith(0);
    expect(onPrev).toHaveBeenCalledWith({ index: 0, value: 0 });
    expect(statesOf(container)).toEqual(["active", "inactive", "inactive"]);
  });

  it("moves forward one step at a time when linear", () => {
    const onUpdateValue = vi.fn();
    const onNext = vi.fn();
    const container = mount(() => (
      <RLStepper items={steps} onUpdateValue={onUpdateValue} onNext={onNext} />
    ));

    click(triggersOf(container)[2]);
    expect(onUpdateValue).not.toHaveBeenCalled();

    click(triggersOf(container)[1]);
    expect(onUpdateValue).toHaveBeenCalledWith(1);
    expect(onNext).toHaveBeenCalledWith({ index: 1, value: 1 });
  });

  it("allows skipping ahead when linear is false", () => {
    const onUpdateValue = vi.fn();
    const container = mount(() => (
      <RLStepper items={steps} linear={false} onUpdateValue={onUpdateValue} />
    ));

    click(triggersOf(container)[2]);
    expect(onUpdateValue).toHaveBeenCalledWith(2);
  });

  it("disables every trigger when disabled", () => {
    const onUpdateValue = vi.fn();
    const container = mount(() => (
      <RLStepper items={steps} disabled onUpdateValue={onUpdateValue} />
    ));

    expect(triggersOf(container).every((trigger) => trigger.disabled)).toBe(true);
    click(triggersOf(container)[0]);
    expect(onUpdateValue).not.toHaveBeenCalled();
  });
});
