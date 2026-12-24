import { flushSync, mount, unmount } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import TableHarness from "./TableHarness.svelte";

let instance: Record<string, unknown> | undefined;

function show(props: Record<string, unknown> = {}) {
  instance = mount(TableHarness, { target: document.body, props });
  flushSync();
}
afterEach(async () => {
  if (instance) await unmount(instance);
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const box = (name: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!;
const status = () => document.querySelector("[role=status]")!.textContent;
const submitted = () => new FormData(document.querySelector("form")!).getAll("file").join("");
const sorts = () =>
  Array.from(document.querySelectorAll(".cf-table-sort-header"), (cell) => cell.getAttribute("aria-sort"));
function press(element: HTMLElement) {
  element.click();
  flushSync();
}

it("keeps one sorted column", () => {
  const onSortChange = vi.fn();
  show({ onSortChange });
  const [name, size] = document.querySelectorAll("button");
  expect(sorts()).toEqual(["ascending", null]);
  press(name!);
  expect(sorts()).toEqual(["descending", null]);
  press(size!);
  expect(sorts()).toEqual([null, "ascending"]);
  expect(onSortChange).toHaveBeenLastCalledWith({ column: "size", direction: "ascending" });
});

it("selects, announces, and resets rows", () => {
  vi.useFakeTimers();
  const onValueChange = vi.fn();
  show({ onValueChange });
  expect(box("Select all").indeterminate).toBe(true);
  expect(status()).toBe("");
  press(box("Select all"));
  expect(submitted()).toBe("ab");
  expect(box("Select all")).toMatchObject({ checked: true, indeterminate: false });
  expect(status()).toBe("Rows selected: 2");
  press(box("Select all"));
  expect(submitted()).toBe("");
  press(box("Select a"));
  expect(onValueChange).toHaveBeenLastCalledWith(["a"]);
  document.querySelector("form")!.reset();
  vi.runAllTimers();
  flushSync();
  expect(submitted()).toBe("b");
  expect(box("Select all")).toMatchObject({ checked: false, indeterminate: true });
  expect(status()).toBe("Rows selected: 1");
});
