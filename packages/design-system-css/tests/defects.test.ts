import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createLoadingButtonController,
  createPolling,
  createSkipLinkController,
  initDesignSystem,
  keepSidebarFocus,
} from "../src/index.js";

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
let stored: Map<string, string>;

beforeEach(() => {
  stored = new Map();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    },
  });
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("initDesignSystem", () => {
  const markup = `<button data-cf-theme-toggle=""></button>
    <div id="part"><div data-cf-tabs=""><div role="tablist"><button role="tab" aria-controls="a">A</button>
    <button role="tab" aria-controls="b">B</button></div><div id="a" role="tabpanel">A</div><div id="b" role="tabpanel">B</div></div>
    <div data-cf-toast-viewport=""></div></div>`;

  for (const order of ["first", "second"] as const)
    it(`shares the controllers of two calls when the ${order} one stops first`, () => {
      document.body.innerHTML = markup;
      const before = document.body.innerHTML;
      const systems = [initDesignSystem(), initDesignSystem(find("#part"))];
      const [stops, stays] = order === "first" ? systems : [...systems].reverse();
      const toggle = find("[data-cf-theme-toggle]");
      // A toggle with two listeners would skip a theme.
      toggle.click();
      expect(systems.map(({ theme }) => theme.getPreference())).toEqual(["light", "light"]);
      expect(systems[0]!.getToastController()).toBe(systems[1]!.getToastController());

      stops!.destroy();
      stops!.destroy();
      stays!.theme.setPreference("dark");
      expect(document.documentElement.dataset.theme).toBe("dark");
      stays!.getToastController()!.toast({ title: "Saved" });
      expect(document.querySelectorAll(".cf-toast")).toHaveLength(1);
      const tabs = document.querySelectorAll<HTMLElement>("[role=tab]");
      tabs[1]!.click();
      expect(tabs[1]!.getAttribute("aria-selected")).toBe("true");

      stays!.destroy();
      expect(document.body.innerHTML).toBe(before);
    });

  it("connects a button that is added later to a dialog that runs already", () => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    document.body.innerHTML = `<dialog class="cf-dialog" id="edit"></dialog>`;
    const first = initDesignSystem();
    document.body.insertAdjacentHTML("beforeend", `<button data-cf-dialog-trigger="edit">Edit</button>`);
    const second = initDesignSystem();
    first.destroy();
    find("button").click();
    expect(find<HTMLDialogElement>("dialog").open).toBe(true);
    second.destroy();
  });

  it("passes the theme options and the time of the copy buttons", async () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.resolve() },
    });
    document.body.innerHTML = `<div data-cf-copy-scope><code data-cf-copy-source>a</code><button data-cf-copy-button>Copy</button></div>`;
    const system = initDesignSystem(document, {
      theme: { storageKey: "site-theme", defaultPreference: "dark" },
      copyResetAfter: 5000,
    });
    expect(system.theme.getPreference()).toBe("dark");
    system.theme.setPreference("light");
    expect([...stored]).toEqual([["site-theme", "light"]]);
    find("button").click();
    await vi.advanceTimersByTimeAsync(4900);
    expect(find("button").dataset.copyState).toBe("copied");
    await vi.advanceTimersByTimeAsync(200);
    expect(find("button").dataset.copyState).toBe("idle");
    system.destroy();
  });
});

describe("createPolling", () => {
  it("pauses, aborts the call that runs, and calls at once when it goes on", async () => {
    vi.useFakeTimers();
    const signals: AbortSignal[] = [];
    const onData = vi.fn();
    const task = (signal: AbortSignal) => {
      signals.push(signal);
      return signals.length === 1 ? new Promise<number>(() => {}) : Promise.resolve(signals.length);
    };
    const polling = createPolling(task, { interval: 1000, enabled: false, onData });
    await polling.refresh();
    await vi.advanceTimersByTimeAsync(3000);
    expect(signals).toHaveLength(0);
    polling.setEnabled(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(signals).toHaveLength(1);
    polling.setEnabled(false);
    expect(signals[0]!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(signals).toHaveLength(1);
    polling.setEnabled(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(onData).toHaveBeenCalledExactlyOnceWith(2);
    polling.destroy();
  });
});

describe("skip link", () => {
  it("moves the focus without a change of the URL, and leaves other clicks alone", () => {
    document.body.innerHTML = `<a class="cf-skip-link" href="#main">Skip</a><a class="cf-skip-link" id="lost" href="#gone">Skip</a><main id="main">Text</main>`;
    const controller = createSkipLinkController(document);
    const click = (selector: string, init: MouseEventInit = {}) =>
      find(selector).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
    expect(click("a", { ctrlKey: true })).toBe(true);
    expect(click("#lost")).toBe(true);
    location.hash = "";
    expect(click("a")).toBe(false);
    expect(document.activeElement).toBe(find("main"));
    expect(location.hash).toBe("");
    find("a").focus();
    expect(find("main").hasAttribute("tabindex")).toBe(false);
    controller.destroy();
    expect(click("a")).toBe(true);
  });
});

describe("loading button", () => {
  it("blocks the submit and the click, also after a change", () => {
    document.body.innerHTML = `<form><button data-loading="true"><span>Send</span></button></form>`;
    const submit = vi.fn((event: Event) => event.preventDefault());
    const click = vi.fn();
    find("form").addEventListener("submit", submit);
    find("button").addEventListener("click", click);
    const controller = createLoadingButtonController(document);
    find("span").click();
    expect([click, submit].map((mock) => mock.mock.calls.length)).toEqual([0, 0]);
    delete find("button").dataset.loading;
    find("span").click();
    expect([click, submit].map((mock) => mock.mock.calls.length)).toEqual([1, 1]);
    controller.destroy();
  });
});

describe("keepSidebarFocus", () => {
  it("ignores a focus outside the drawer", () => {
    document.body.innerHTML = `<button>Out</button><div id="root"><nav class="cf-sidebar__nav"><a href="/a">A</a></nav></div>`;
    find("button").focus();
    keepSidebarFocus(find("#root"))();
    expect(document.activeElement).toBe(find("button"));
  });
});
