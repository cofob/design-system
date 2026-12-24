import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  CheckboxGroup,
  CommandPalette,
  NumberField,
  RadioGroup,
  SegmentedControl,
} from "../../src/lib/index.js";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];
const groups = [{ id: "do", label: "Do", commands: [{ id: "draft", label: "Draft" }] }];
const names = ["segments", "radios", "boxes"];
let mounted: Record<string, unknown>[] = [];

function show(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Component<any, any, any>,
  props: Record<string, unknown>,
  target: Element = document.body,
) {
  mounted.push(mount(component, { target, props }));
  flushSync();
}
const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const input = (name: string, value: string) =>
  get<HTMLInputElement>(`input[name="${name}"][value="${value}"]`);
const checked = (name: string) => ["a", "b"].filter((value) => input(name, value).checked).join();
function reset() {
  get<HTMLFormElement>("form").reset();
  vi.runAllTimers();
  flushSync();
}
function type(text: string) {
  const field = get<HTMLInputElement>("input[type=number]");
  field.value = text;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(async () => {
  for (const instance of mounted) await unmount(instance);
  mounted = [];
  document.body.innerHTML = "";
  vi.useRealTimers();
});

it("restores and reports initial values once on form reset", async () => {
  document.body.innerHTML = "<form></form>";
  const form = get("form");
  const onValueChange = vi.fn();
  show(SegmentedControl, { label: "S", name: "segments", options, defaultValue: "a", onValueChange }, form);
  show(RadioGroup, { label: "R", name: "radios", options, defaultValue: "a", onValueChange }, form);
  show(CheckboxGroup, { label: "C", name: "boxes", options, defaultValue: ["a"], onValueChange }, form);
  show(NumberField, { label: "N", defaultValue: 1, onValueChange }, form);
  const pickB = () => {
    for (const name of names) input(name, "b").click();
    input("boxes", "a").click();
    type("5");
  };
  // A choice that returns to the initial value is not a change.
  input("boxes", "b").click();
  input("boxes", "b").click();
  onValueChange.mockClear();
  reset();
  expect(onValueChange).not.toHaveBeenCalled();

  pickB();
  expect(names.map(checked)).toEqual(["b", "b", "b"]);
  onValueChange.mockClear();
  form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
  reset();
  expect(names.map(checked)).toEqual(["b", "b", "b"]);
  expect(onValueChange).not.toHaveBeenCalled();

  reset();
  await Promise.resolve();
  expect(names.map(checked)).toEqual(["a", "a", "a"]);
  expect(get<HTMLInputElement>("input[type=number]").value).toBe("1");
  expect(onValueChange.mock.calls.flat()).toHaveLength(4);
  expect(onValueChange.mock.calls.flat()).toEqual(expect.arrayContaining(["a", "a", ["a"], 1]));
});

it("closes CommandPalette on a backdrop click but not on a drag that starts inside", () => {
  const onOpenChange = vi.fn();
  show(CommandPalette, { groups, defaultOpen: true, onOpenChange });
  const dialog = get("dialog");
  const send = (target: Element, name: string) => target.dispatchEvent(new Event(name, { bubbles: true }));
  send(get("[role=combobox]"), "pointerdown");
  send(dialog, "click");
  expect(onOpenChange).not.toHaveBeenCalled();
  send(dialog, "pointerdown");
  send(dialog, "click");
  expect(onOpenChange.mock.calls).toEqual([[false]]);
});

it("keeps CommandPalette open when the binding refuses to close it", () => {
  show(CommandPalette, {
    groups,
    get open() {
      return true;
    },
    set open(_next: boolean) {},
  });
  get(".cf-command-palette__close").click();
  flushSync();
  expect(get<HTMLDialogElement>("dialog").open).toBe(true);
});
