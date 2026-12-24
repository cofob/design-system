import { readFile } from "node:fs/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCommandPaletteController,
  createCommandSearch,
  createSidebarController,
  initDesignSystem,
  matchesMediaQuery,
  VIEWPORT_QUERIES,
  watchMediaQuery,
  type CommandGroupModel,
} from "../src/index.js";

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
const group = (...labels: string[]): CommandGroupModel[] => [
  { id: "found", label: "Found", commands: labels.map((label) => ({ id: label, label })) },
];

function mockMedia(initial = false) {
  const listeners = new Set<() => void>();
  const media = {
    matches: initial,
    addEventListener: vi.fn((_type: string, listener: () => void) => listeners.add(listener)),
    removeEventListener: vi.fn((_type: string, listener: () => void) => listeners.delete(listener)),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => media),
  );
  return {
    media,
    listeners,
    set(matches: boolean) {
      media.matches = matches;
      for (const listener of [...listeners]) listener();
    },
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("media queries", () => {
  it("exports the same viewport queries as tokens.css", async () => {
    // jsdom replaces URL, and Node accepts only its own class.
    const path = `${process.cwd()}/src/styles/tokens.css` as unknown as URL;
    const css = await readFile(path, "utf8");
    const queries = [...css.matchAll(/@custom-media --cf-viewport-(\w+) (.+);/gu)].map((match) => [
      match[1],
      match[2],
    ]);
    expect(Object.fromEntries(queries)).toEqual(VIEWPORT_QUERIES);
  });

  it("shares one listener for each query and removes it with the last watcher", () => {
    const { media, set } = mockMedia();
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = watchMediaQuery("(x)", first);
    const stopSecond = watchMediaQuery("(x)", second);
    expect(media.addEventListener).toHaveBeenCalledOnce();
    expect(matchesMediaQuery("(x)")).toBe(false);
    set(true);
    expect(matchesMediaQuery("(x)")).toBe(true);
    expect(first).toHaveBeenCalledExactlyOnceWith(true);
    stopFirst();
    stopFirst();
    set(false);
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledTimes(2);
    expect(media.removeEventListener).not.toHaveBeenCalled();
    stopSecond();
    expect(media.removeEventListener).toHaveBeenCalledOnce();
  });
});

describe("sidebar controller", () => {
  const markup = `<div data-cf-sidebar=""><nav class="cf-sidebar__nav"><a href="#one">One</a></nav><button aria-controls="menu" aria-expanded="false">Menu</button><dialog class="cf-drawer" id="menu"><button data-cf-dialog-close="">Close</button><div class="cf-drawer__body"></div></dialog></div>`;
  beforeEach(() => {
    document.body.innerHTML = markup;
  });

  it("moves the navigation into the drawer and back", async () => {
    const root = find("[data-cf-sidebar]");
    const nav = find("nav");
    const controller = createSidebarController(root);
    find("button").focus();
    find("button").click();
    expect(find(".cf-drawer__body").firstElementChild).toBe(nav);
    find("a").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
    expect(controller.isOpen()).toBe(true);
    find("a").click();
    expect(controller.isOpen()).toBe(false);
    expect(root.firstElementChild).toBe(nav);
    await Promise.resolve();
    expect(document.activeElement).toBe(find("button"));
  });

  it("closes on a wide screen and restores the markup on destroy", () => {
    const { set, listeners } = mockMedia();
    const enhanced = initDesignSystem(document);
    find("button").click();
    expect(find<HTMLDialogElement>("dialog").open).toBe(true);
    set(true);
    expect(find<HTMLDialogElement>("dialog").open).toBe(false);
    find("button").click();
    enhanced.destroy();
    expect(listeners.size).toBe(0);
    find("dialog").removeAttribute("data-state");
    expect(document.body.innerHTML).toBe(markup);
  });
});

describe("command search", () => {
  it("waits for a pause, aborts the older request, and drops its late answer", async () => {
    vi.useFakeTimers();
    const answers = new Map<string, (groups: CommandGroupModel[]) => void>();
    const signals: AbortSignal[] = [];
    const search = vi.fn((query: string, signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<CommandGroupModel[]>((resolve) => answers.set(query, resolve));
    });
    const states: { loading: boolean; labels: string[] }[] = [];
    const controller = createCommandSearch(search, ({ groups, loading }) =>
      states.push({ loading, labels: groups.flatMap(({ commands }) => commands.map(({ label }) => label)) }),
    );
    controller.run("a");
    controller.run("ab");
    await vi.advanceTimersByTimeAsync(200);
    expect(search.mock.calls.map(([query]) => query)).toEqual(["ab"]);
    controller.run("abc");
    expect(signals[0]!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(200);
    answers.get("abc")!(group("New"));
    await vi.advanceTimersByTimeAsync(0);
    answers.get("ab")!(group("Old"));
    await vi.advanceTimersByTimeAsync(0);
    expect(states).toEqual([
      { loading: true, labels: [] },
      { loading: false, labels: ["New"] },
    ]);
    controller.run(" ");
    expect(states.at(-1)).toEqual({ loading: false, labels: [] });
  });
});

describe("command palette pages and search", () => {
  const item = (value: string, extra = "") =>
    `<button type="button" role="option" data-value="${value}" ${extra}>${value}</button>`;
  beforeEach(() => {
    document.body.innerHTML = `
      <dialog data-cf-command-palette>
        <button data-cf-command-palette-back hidden>Back</button>
        <input data-cf-command-palette-input>
        <div data-cf-command-palette-title></div>
        <div data-cf-command-palette-list>
          <div role="group">${item("Copy")}${item("Theme", `data-cf-command-palette-open="theme"`)}</div>
          <div role="group" data-cf-command-palette-page="theme">${item("Light")}${item("Dark")}</div>
        </div>
        <div data-cf-command-palette-status></div>
      </dialog>`;
  });
  const visible = () =>
    [...document.querySelectorAll<HTMLElement>("[role=option]")]
      .filter((element) => !element.closest("[hidden]"))
      .map((element) => element.textContent);
  const input = () => find<HTMLInputElement>("input");
  const status = () => find("[data-cf-command-palette-status]").textContent;

  it("opens a page, returns with Backspace and the button, and runs a nested command", async () => {
    const onSelect = vi.fn();
    const before = document.body.innerHTML;
    const controller = createCommandPaletteController(find("dialog"), { onSelect });
    controller.open();
    expect(visible()).toEqual(["Copy", "Theme"]);
    press(input(), "ArrowDown");
    press(input(), "Enter");
    expect(controller.isOpen()).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
    expect(visible()).toEqual(["Light", "Dark"]);
    expect(find("[data-cf-command-palette-title]").textContent).toBe("Theme");
    press(input(), "Enter", { repeat: true });
    expect(controller.isOpen()).toBe(true);

    controller.setQuery("dark");
    press(input(), "Backspace");
    expect(visible()).toEqual(["Dark"]);
    controller.setQuery("");
    press(input(), "Backspace", { repeat: true });
    expect(visible()).toEqual(["Light", "Dark"]);
    press(input(), "Backspace");
    expect(visible()).toEqual(["Copy", "Theme"]);
    expect(find("[data-active]").dataset.value).toBe("Theme");
    expect(find("[data-cf-command-palette-back]").hidden).toBe(true);

    find("[data-value=Theme]").click();
    find("[data-cf-command-palette-back]").click();
    expect(visible()).toEqual(["Copy", "Theme"]);
    expect(document.activeElement).toBe(input());
    find("[data-value=Theme]").click();
    press(input(), "Enter");
    await Promise.resolve();
    await Promise.resolve();
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("Light", expect.any(HTMLButtonElement));
    controller.open();
    expect(visible()).toEqual(["Copy", "Theme"]);
    controller.destroy();
    expect(document.body.innerHTML).toBe(before);
  });

  it("shows loaded commands, runs them after closing, and reports a failure", async () => {
    vi.useFakeTimers();
    const before = document.body.innerHTML;
    const onSelect = vi.fn();
    const controller = createCommandPaletteController(find("dialog"), {
      onSelect,
      search: async (query) => {
        if (query === "fail") throw new Error("offline");
        if (query === "none") return [];
        return group("<b>Anna</b>");
      },
    });
    controller.open();
    controller.setQuery("an");
    expect(status()).toBe("Loading results");
    await vi.advanceTimersByTimeAsync(200);
    expect(status()).toBe("");
    expect(visible()).toEqual(["<b>Anna</b>"]);
    press(input(), "Enter");
    await vi.advanceTimersByTimeAsync(0);
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("<b>Anna</b>", expect.any(HTMLButtonElement));

    controller.open();
    expect(visible()).toEqual(["Copy", "Theme"]);
    controller.setQuery("fail");
    await vi.advanceTimersByTimeAsync(200);
    expect(status()).toBe("Could not load results");
    controller.setQuery("none");
    await vi.advanceTimersByTimeAsync(200);
    expect(status()).toBe("No commands found");
    controller.setQuery("an");
    await vi.advanceTimersByTimeAsync(200);
    controller.destroy();
    expect(document.body.innerHTML).toBe(before);
  });
});
