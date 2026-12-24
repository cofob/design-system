import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, expect, it } from "vitest";
import { DescriptionList, LineChart } from "../../src/lib/index.js";

let instance: Record<string, unknown> | undefined;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show(component: Component<any, any, any>, props: Record<string, unknown>) {
  instance = mount(component, { target: document.body, props });
  flushSync();
}
const slider = () => document.querySelector<HTMLInputElement>("input")!;
function fire(event: Event) {
  slider().dispatchEvent(event);
  flushSync();
}

afterEach(() => {
  if (instance) void unmount(instance);
  instance = undefined;
  document.body.innerHTML = "";
});

const series = [{ label: "Visits", points: [10, 20, 30].map((y, x) => ({ x, y })) }];

it("LineChart binds the cursor and shows its values", () => {
  const calls: (number | null)[] = [];
  const props = $state({
    label: "Visits by week",
    series,
    cursor: null as number | null,
    onCursorChange: (x: number | null) => calls.push(x),
  });
  show(LineChart, props);
  expect(document.querySelector("label")!.htmlFor).toBe(slider().id);
  fire(new FocusEvent("focusin", { bubbles: true }));
  slider().value = "1";
  fire(new Event("input", { bubbles: true }));
  expect(slider().getAttribute("aria-valuetext")).toBe("1: Visits 20");
  fire(new FocusEvent("focusout", { bubbles: true }));
  expect(calls).toEqual([2, 1, null]);
  expect(document.querySelector(".cf-line-chart__cursor")).toBeNull();
  props.cursor = 0;
  flushSync();
  expect(slider().value).toBe("0");
  expect(document.querySelector(".cf-line-chart__value")!.textContent).toBe("10");
});

it("DescriptionList shows a detail and marks the total", () => {
  show(DescriptionList, {
    items: [
      { term: "Keycaps", detail: "Walnut", description: "€95" },
      { term: "Total", description: "€95", total: true },
    ],
  });
  expect(Array.from(document.querySelectorAll("dt"), (term) => term.textContent!.trim())).toEqual([
    "Keycaps Walnut",
    "Total",
  ]);
  expect(document.querySelectorAll("[data-total]")).toHaveLength(1);
});
