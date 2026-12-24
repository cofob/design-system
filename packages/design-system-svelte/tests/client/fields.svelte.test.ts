import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import {
  DateField,
  PasswordInput,
  SearchField,
  Textarea,
  TextField,
  TimeField,
} from "../../src/lib/index.js";

const mounted: Record<string, unknown>[] = [];

function show(
  // Component prop types are contravariant, so a shared helper has to accept any of them.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Component<any, any, any>,
  props: Record<string, unknown>,
) {
  const form = document.createElement("form");
  document.body.append(form);
  mounted.push(mount(component, { target: form, props }));
  flushSync();
  return form;
}

const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const type = (value: string) => {
  const control = get<HTMLInputElement>("input, textarea");
  control.value = value;
  control.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const press = (key: string) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  get("input").dispatchEvent(event);
  flushSync();
  return event;
};

afterEach(async () => {
  for (const instance of mounted.splice(0)) await unmount(instance);
  document.body.replaceChildren();
  vi.useRealTimers();
});

it.each([
  ["date", DateField, "2026-08-10"],
  ["time", TimeField, "09:30"],
])("reports ISO values of a %s field", (inputType, component, value) => {
  const onValueChange = vi.fn();
  show(component, { label: "When", onValueChange });
  type(value);
  expect(get<HTMLInputElement>("input").type).toBe(inputType);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(value);
});

it("shows a password and hides it before submit handlers run", () => {
  const form = show(PasswordInput, { label: "Password", defaultValue: "secret" });
  const input = get<HTMLInputElement>("input");
  const toggle = get<HTMLButtonElement>("button");
  toggle.click();
  flushSync();
  expect([input.type, input.value, toggle.ariaPressed ?? toggle.getAttribute("aria-pressed")]).toEqual([
    "text",
    "secret",
    "true",
  ]);
  let submitted = "";
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted = input.type;
  });
  form.requestSubmit();
  flushSync();
  expect(submitted).toBe("password");
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
});

it("clears a search with the button and Escape, and reports Enter", () => {
  const onSearch = vi.fn();
  const onValueChange = vi.fn();
  show(SearchField, { label: "Search", defaultValue: "tax", onSearch, onValueChange });
  press("Enter");
  expect(onSearch).toHaveBeenCalledExactlyOnceWith("tax");
  get<HTMLButtonElement>("button").click();
  flushSync();
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("");
  expect(get<HTMLInputElement>("input").value).toBe("");
  expect(document.activeElement).toBe(get("input"));
  type("vat");
  expect(press("Escape").defaultPrevented).toBe(true);
  expect(press("Escape").defaultPrevented).toBe(false);
});

it.each([
  ["TextField", TextField],
  ["Textarea", Textarea],
])("counts the characters of %s, also after a form reset", (_, component) => {
  vi.useFakeTimers();
  const form = show(component, { label: "Title", maxlength: 20, defaultValue: "abc", showCount: true });
  const count = () => get(".cf-character-counter > span").textContent;
  expect(count()).toBe("3/20");
  type("a".repeat(19));
  expect(count()).toBe("19/20");
  expect(get("[aria-live]").textContent).toBe("");
  vi.advanceTimersByTime(1000);
  flushSync();
  expect(get("[aria-live]").textContent).toBe("Characters left: 1");
  form.reset();
  vi.advanceTimersByTime(0);
  flushSync();
  expect(get("[aria-live]").textContent).toBe("");
});

it("passes the autosize rows to CSS and keeps the own style", () => {
  show(Textarea, { label: "Note", autosize: true, rows: 2, maxRows: 6, style: "color: red" });
  const { style, dataset } = get("textarea");
  expect(dataset.autosize).toBe("true");
  expect(style.getPropertyValue("--cf-textarea-rows")).toBe("2");
  expect(style.getPropertyValue("--cf-textarea-max-rows")).toBe("6");
  expect(style.color).toBe("red");
});
