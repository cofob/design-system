import { createRawSnippet, flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Button, SkipLink, Stepper, ThemeProvider } from "../../src/lib/index.js";

let mounted: Record<string, unknown>[] = [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show(component: Component<any, any, any>, props: Record<string, unknown>, target = document.body) {
  mounted.push(mount(component, { target, props }));
  flushSync();
}
const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const stored = new Map<string, string>();

beforeEach(() => {
  stored.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(async () => {
  for (const instance of mounted) await unmount(instance);
  mounted = [];
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

it("Stepper announces a failed step that is also the current one", () => {
  const items = [
    { id: "a", label: "Build" },
    { id: "b", label: "Test", state: "error" },
    { id: "c", label: "Lint", state: "error" },
  ];
  show(Stepper, { items, currentStep: "b", errorLabel: "Not passed" });
  const steps = [...document.querySelectorAll("li")];
  expect(steps.map((step) => step.querySelector(".cf-visually-hidden")!.textContent!.trim())).toEqual([
    "Completed",
    "Not passed",
    "Not passed",
  ]);
  expect(steps.map((step) => Boolean(step.querySelector("[aria-current=step]")))).toEqual([
    false,
    true,
    false,
  ]);
});

it("SkipLink moves the focus without a navigation", () => {
  document.body.innerHTML = `<main id="main-content" tabindex="-1"></main>`;
  show(SkipLink, {});
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  get("a").dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(get("main"));
});

it("a loading Button keeps the focus and blocks the click and the submit", () => {
  document.body.innerHTML = "<form></form>";
  const submit = vi.fn((event: Event) => event.preventDefault());
  get("form").addEventListener("submit", submit);
  const onclick = vi.fn();
  const props = $state({
    type: "submit",
    loading: false,
    onclick,
    children: createRawSnippet(() => ({ render: () => "<span>Send</span>" })),
  });
  show(Button, props, get("form"));
  get("button").focus();
  props.loading = true;
  flushSync();
  expect(document.activeElement).toBe(get("button"));
  get("button").click();
  expect(onclick).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
  props.loading = false;
  flushSync();
  get("button").click();
  expect(onclick).toHaveBeenCalledOnce();
  expect(submit).toHaveBeenCalledOnce();
});

it("ThemeProvider reports a change, but not the stored theme at the start", () => {
  stored.set("cf-theme", "dark");
  const onPreferenceChange = vi.fn();
  show(ThemeProvider, { onPreferenceChange });
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(onPreferenceChange).not.toHaveBeenCalled();
  window.dispatchEvent(new StorageEvent("storage", { key: "cf-theme", newValue: "light" }));
  expect(onPreferenceChange.mock.calls).toEqual([["light"]]);
});
