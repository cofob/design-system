import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CommandPalette, Sidebar, TabNav } from "../../src/lib/index.js";

let mounted: Record<string, unknown>[] = [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show(component: Component<any, any, any>, props: Record<string, unknown>) {
  mounted.push(mount(component, { target: document.body, props }));
  flushSync();
}
const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const options = () => [...document.querySelectorAll("[role=option]")].map((item) => item.textContent!.trim());
const input = () => get<HTMLInputElement>("[role=combobox]");
const status = () => get("[role=status]").textContent;
function press(key: string, init: KeyboardEventInit = {}) {
  input().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  flushSync();
}
function type(value: string) {
  input().value = value;
  input().dispatchEvent(new Event("input", { bubbles: true }));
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
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(async () => {
  for (const instance of mounted) await unmount(instance);
  mounted = [];
  document.body.innerHTML = "";
  vi.useRealTimers();
});

it("Sidebar moves the navigation into the drawer and closes on a link", () => {
  show(Sidebar, {
    label: "Site",
    groups: [
      {
        id: "more",
        label: "More",
        collapsible: true,
        defaultOpen: false,
        links: [{ href: "#b", label: "B" }],
      },
    ],
  });
  expect(get<HTMLDetailsElement>("details").open).toBe(false);
  get<HTMLDetailsElement>("details").open = true;
  get("details").dispatchEvent(new Event("toggle"));
  get(".cf-sidebar__toggle").click();
  flushSync();
  expect(document.querySelectorAll("nav")).toHaveLength(1);
  expect(get("dialog nav")).not.toBeNull();
  expect(get<HTMLDetailsElement>("details").open).toBe(true);
  get("a").click();
  flushSync();
  expect(get<HTMLDialogElement>("dialog").open).toBe(false);
  expect(get(".cf-sidebar > nav")).not.toBeNull();
});

it("TabNav marks the current page", () => {
  show(TabNav, { label: "Project", links: [{ href: "/a", label: "A", current: true }] });
  expect(get("nav[aria-label=Project] [aria-current=page]").textContent).toBe("A");
});

it("CommandPalette opens a page, returns, and runs a nested command", () => {
  const onSelect = vi.fn();
  show(CommandPalette, {
    defaultOpen: true,
    onSelect,
    groups: [
      {
        id: "do",
        label: "Do",
        commands: [
          { id: "copy", label: "Copy" },
          {
            id: "theme",
            label: "Theme",
            groups: [{ id: "t", label: "Themes", commands: [{ id: "light", label: "Light" }] }],
          },
        ],
      },
    ],
  });
  press("End");
  press("Enter");
  expect(options()).toEqual(["Light"]);
  expect(get(".cf-command-palette__title").textContent).toBe("Theme");
  press("Enter", { repeat: true });
  press("Backspace", { repeat: true });
  expect(options()).toEqual(["Light"]);
  press("Backspace");
  expect(options()).toEqual(["Copy", "Theme"]);
  expect(get("[aria-selected=true]").textContent).toContain("Theme");
  press("Enter");
  get(".cf-command-palette__back").click();
  flushSync();
  expect(document.activeElement).toBe(input());
  press("Enter");
  expect(onSelect).not.toHaveBeenCalled();
  press("Enter");
  expect(onSelect.mock.calls[0]![0]).toMatchObject({ id: "light" });
  expect(get<HTMLDialogElement>("dialog").open).toBe(false);
});

it("CommandPalette loads results, drops late answers, and reports a failure", async () => {
  const answers = new Map<string, (groups: unknown[]) => void>();
  show(CommandPalette, {
    defaultOpen: true,
    search: (query: string) =>
      query === "fail"
        ? Promise.reject(new Error("offline"))
        : new Promise((resolve) => answers.set(query, resolve)),
  });
  const wait = async (time = 0) => {
    await vi.advanceTimersByTimeAsync(time);
    flushSync();
  };
  const answer = (query: string, label: string) => {
    answers.get(query)!([{ id: "found", label: "Found", commands: [{ id: label, label }] }]);
    return wait();
  };
  expect(status()).toBe("");
  type("a");
  expect(status()).toBe("Loading results");
  await wait(200);
  type("an");
  await wait(200);
  await answer("an", "Anna");
  await answer("a", "Late");
  expect(options()).toEqual(["Anna"]);
  type("fail");
  await wait(200);
  expect(status()).toBe("Could not load results");
  expect(options()).toEqual([]);
});
