import { flushSync, mount, tick, unmount } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Calendar, CodeBlock, Kbd, Log, Tabs, useShortcuts } from "../../src/lib/index.js";

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (key: string, init: KeyboardEventInit = {}) =>
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
  );

let instances: Record<string, unknown>[] = [];
const show = <Props extends Record<string, unknown>>(
  component: Parameters<typeof mount<Props, Record<string, unknown>>>[0],
  props: Props,
) => {
  const instance = mount(component, { target: document.body, props });
  instances.push(instance);
  flushSync();
};
const clear = async () => {
  await Promise.all(instances.map((instance) => unmount(instance)));
  instances = [];
};
function stubStorage(): void {
  // Node may expose an unavailable localStorage in place of the jsdom one.
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
}

beforeEach(stubStorage);
afterEach(clear);

it("renders the lines of Log", () => {
  show(Log, {
    label: "Server log",
    query: "port",
    announce: true,
    lines: [{ id: 1, time: "2026-07-14T08:41:07Z", level: "error", text: "The port is closed" }],
  });
  expect(find("[role=log]").getAttribute("aria-live")).toBe("polite");
  expect(find("li").textContent.trim()).toBe("08:41:07 error The port is closed");
  expect(find("li").dataset.tone).toBe("danger");
  expect(find("mark").textContent).toBe("port");
});

it("moves the focus of Calendar over the end of a month and selects a day", async () => {
  const props = $state({
    value: "2026-07-31",
    onValueChange: vi.fn(),
    onMonthChange: vi.fn(),
    isDateDisabled: (date: string) => date === "2026-08-02",
  });
  show(Calendar, props);
  const day = (date: string) => find(`[data-date="${date}"]`);
  day("2026-07-31").focus();
  press("ArrowRight");
  await tick();
  expect(document.activeElement).toBe(day("2026-08-01"));
  expect(find(".cf-calendar__title").textContent).toBe("August 2026");
  day("2026-08-01").click();
  day("2026-08-02").click();
  flushSync();
  expect(props.onValueChange.mock.calls).toEqual([["2026-08-01"]]);
  expect(props.onMonthChange.mock.calls).toEqual([["2026-08"]]);
  expect(day("2026-08-01").getAttribute("aria-pressed")).toBe("true");
});

it("uses new shortcuts and stops them", () => {
  const actions = [vi.fn(), vi.fn()];
  let index = $state(0);
  const stop = $effect.root(() => {
    useShortcuts(
      () => ({ "mod+s": actions[index]! }),
      () => ({ singleKeys: false }),
    );
  });
  flushSync();
  press("s", { ctrlKey: true });
  index = 1;
  flushSync();
  press("s", { ctrlKey: true });
  stop();
  press("s", { ctrlKey: true });
  expect(actions.map((action) => action.mock.calls.length)).toEqual([1, 1]);
});

it("shares the selection of Tabs and restores it", async () => {
  const tabs = ["npm", "pnpm"].map((id) => ({ id, label: id, content: `${id} text` }));
  const page = () => {
    show(Tabs, { tabs, syncKey: "manager" });
    show(Tabs, { tabs, syncKey: "manager" });
    show(Tabs, { tabs });
  };
  const selected = () =>
    [...document.querySelectorAll("[role=tab][aria-selected=true]")].map((tab) => tab.textContent.trim());
  page();
  document.querySelectorAll<HTMLElement>("[role=tab]")[1]!.click();
  flushSync();
  expect(selected()).toEqual(["pnpm", "pnpm", "npm"]);
  await clear();
  page();
  expect(selected()).toEqual(["pnpm", "pnpm", "npm"]);
});

it("shows the title of CodeBlock instead of the language", () => {
  show(CodeBlock, { language: "ts", title: "main.ts", code: "1" });
  expect(find(".cf-code-block__title").textContent).toBe("main.ts");
  expect(document.querySelector(".cf-code-block__language")).toBeNull();
  expect(find(".cf-code-copy").getAttribute("aria-label")).toBe("Copy main.ts");
  expect(find("pre").getAttribute("aria-label")).toBe("main.ts");
});

it("shows a key sequence", () => {
  show(Kbd, { shortcut: "g o" });
  expect(find(".cf-visually-hidden").textContent).toBe("G then O");
});
