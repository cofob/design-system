import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import { ColorField, NumberField, Slider } from "../../src/lib/index.js";

let instance: Record<string, unknown> | undefined;
let calls: [string, unknown][] = [];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show(component: Component<any, any, any>, props: Record<string, unknown>) {
  document.body.innerHTML = "<form></form>";
  calls = [];
  instance = mount(component, { target: document.querySelector("form")!, props });
  flushSync();
}
const get = <T extends Element = HTMLInputElement>(selector: string) => document.querySelector<T>(selector)!;
function fire(target: Element, event: Event) {
  target.dispatchEvent(event);
  flushSync();
}
function type(target: HTMLInputElement, text: string) {
  target.value = text;
  fire(target, new Event("input", { bubbles: true }));
}
const key = (target: Element, type: string, name: string, init = {}) =>
  fire(target, new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true, ...init }));
function pointer(target: Element, type: string, clientX: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX });
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
  fire(target, event);
}

/** The state of the objects that a NumberField stands for. */
function showObjects(start: number[], extra: Record<string, unknown> = {}) {
  let objects = $state(start);
  show(NumberField, {
    label: "Size",
    ...extra,
    get value() {
      return objects[0];
    },
    get mixed() {
      return objects.some((value) => value !== objects[0]);
    },
    onValueChange(value: number) {
      calls.push(["change", value]);
      objects = objects.map(() => value);
    },
    onValueCommit: (value: number) => calls.push(["commit", value]),
  });
  return {
    select(next: number[]) {
      objects = next;
      flushSync();
    },
  };
}

afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = "";
  vi.useRealTimers();
});

it("NumberField calculates, and steps from typed text", () => {
  showObjects([2], { calculate: true, unit: "°", maximumFractionDigits: 2, name: "size" });
  const input = get("input");
  expect(input.type).toBe("text");
  type(input, "10/3");
  expect(calls).toEqual([]);
  key(input, "keydown", "Enter");
  expect(input.value).toBe("3.33");
  expect(input.getAttribute("aria-valuetext")).toBe("3.33°");
  type(input, "2 px");
  fire(input, new Event("blur"));
  expect(input.value).toBe("3.33");
  type(input, "2");
  key(input, "keydown", "ArrowUp", { altKey: true });
  key(input, "keyup", "ArrowUp");
  type(input, "9");
  key(input, "keydown", "Escape");
  expect(input.value).toBe("2.1");
  expect(calls).toEqual([
    ["change", 3.33],
    ["commit", 3.33],
    ["change", 2],
    ["change", 2.1],
    ["commit", 2.1],
  ]);
});

it("NumberField commits typed numbers after the limits", () => {
  showObjects([2], { max: 5 });
  const input = get("input");
  type(input, "4");
  type(input, "42");
  fire(input, new Event("change", { bubbles: true }));
  fire(input, new Event("blur"));
  expect(calls).toEqual([
    ["change", 4],
    ["change", 5],
    ["commit", 5],
  ]);
});

it("NumberField gives one number to different values, and shows other different values again", () => {
  const { select } = showObjects([2, 7], { calculate: true });
  const input = get("input");
  expect(input.value).toBe("");
  expect(input.getAttribute("aria-valuetext")).toBe("Different values");
  type(input, "2");
  fire(input, new Event("blur"));
  expect(input.value).toBe("2");
  select([3, 4]);
  expect(input.value).toBe("");
  expect(input.placeholder).toBe("—");
  expect(calls).toEqual([
    ["change", 2],
    ["commit", 2],
  ]);
});

it("NumberField drags the label, commits once, and returns to the start on Escape", () => {
  showObjects([2], { scrub: true });
  const label = get<HTMLElement>("label");
  pointer(label, "pointerdown", 0);
  pointer(label, "pointermove", 4);
  pointer(label, "pointermove", 12);
  pointer(label, "pointerup", 12);
  pointer(label, "pointerdown", 0);
  pointer(label, "pointermove", 8);
  key(document.body, "keydown", "Escape");
  pointer(label, "pointerup", 8);
  expect(get("input").value).toBe("5");
  expect(calls).toEqual([
    ["change", 3],
    ["change", 5],
    ["commit", 5],
    ["change", 7],
    ["change", 5],
  ]);
});

const callbacks = {
  onValueChange: (value: unknown) => calls.push(["change", value]),
  onValueCommit: (value: unknown) => calls.push(["commit", value]),
};

it("Slider commits a drag once and a held key once", () => {
  show(Slider, { label: "Volume", defaultValue: 10, ...callbacks });
  const input = get("input");
  type(input, "20");
  type(input, "30");
  fire(input, new Event("change"));
  key(input, "keydown", "ArrowRight");
  type(input, "31");
  fire(input, new Event("change"));
  type(input, "32");
  key(input, "keyup", "ArrowRight");
  expect(calls).toEqual([
    ["change", 20],
    ["change", 30],
    ["commit", 30],
    ["change", 31],
    ["change", 32],
    ["commit", 32],
  ]);
});

it("ColorField reports the picker at once and the text when it is finished", () => {
  vi.useFakeTimers();
  show(ColorField, { label: "Accent", name: "accent", defaultValue: "#0ea5e9", ...callbacks });
  const picker = get("input[type=color]");
  const text = get("input[name=accent]");
  type(picker, "#111111");
  type(picker, "#222222");
  fire(picker, new Event("change", { bubbles: true }));
  expect(text.value).toBe("#222222");
  type(text, "ABC");
  key(text, "keydown", "Enter");
  expect(new FormData(get<HTMLFormElement>("form")).get("accent")).toBe("#aabbcc");
  expect(picker.value).toBe("#aabbcc");
  type(text, "red");
  fire(text, new Event("blur"));
  expect(text.value).toBe("#aabbcc");
  get<HTMLFormElement>("form").reset();
  vi.runAllTimers();
  flushSync();
  expect(picker.value).toBe("#0ea5e9");
  expect(calls).toEqual([
    ["change", "#111111"],
    ["change", "#222222"],
    ["commit", "#222222"],
    ["change", "#aabbcc"],
    ["commit", "#aabbcc"],
    ["change", "#0ea5e9"],
    ["commit", "#0ea5e9"],
  ]);
});
