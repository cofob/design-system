import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTableOfContentsController, initDesignSystem } from "../src/index.js";

let notify: (states: Record<string, boolean>) => void;
let observed: Element[];
const disconnect = vi.fn();

beforeEach(() => {
  observed = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        notify = (states) =>
          callback(
            Object.entries(states).map(([id, isIntersecting]) => ({
              target: document.getElementById(id)!,
              isIntersecting,
            })) as unknown as IntersectionObserverEntry[],
            this as unknown as IntersectionObserver,
          );
      }
      observe(element: Element) {
        observed.push(element);
      }
      disconnect = disconnect;
    },
  );
  document.body.innerHTML = `
    <nav data-cf-table-of-contents>
      <a href="#intro">Intro</a>
      <a href="#caf%C3%A9">Café</a>
      <a href="#missing">Missing</a>
      <a href="#end">End</a>
    </nav>
    <h2 id="intro"></h2><h3 id="café"></h3><h2 id="end"></h2>`;
  // A long page, so the end-of-page rule stays out of the way.
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 5000 });
  Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, value: 500 });
});
afterEach(() => {
  vi.unstubAllGlobals();
  disconnect.mockClear();
  document.body.innerHTML = "";
  document.documentElement.scrollTop = 0;
  Reflect.deleteProperty(document.documentElement, "scrollHeight");
  Reflect.deleteProperty(document.documentElement, "clientHeight");
});

const nav = () => document.querySelector<HTMLElement>("nav")!;
const current = () =>
  Array.from(document.querySelectorAll("[aria-current='location']")).map((link) => link.textContent);

describe("table of contents controller", () => {
  it("marks the last passed heading in both directions and ignores missing targets", () => {
    const onActiveChange = vi.fn();
    const controller = createTableOfContentsController(nav(), { onActiveChange });
    expect(observed.map((element) => element.id)).toEqual(["intro", "café", "end"]);
    notify({ intro: false, café: false, end: false });
    expect(current()).toEqual([]);
    notify({ intro: true, café: true });
    expect(current()).toEqual(["Café"]);
    expect(controller.getActiveId()).toBe("café");
    notify({ café: false });
    expect(current()).toEqual(["Intro"]);
    notify({ intro: false });
    expect(current()).toEqual([]);
    expect(onActiveChange.mock.calls.flat()).toEqual(["café", "intro", null]);
  });

  it("marks the last section at the end of the page and the followed link when several share it", () => {
    createTableOfContentsController(nav());
    document.documentElement.scrollTop = 4500;
    notify({ intro: true });
    expect(current()).toEqual(["End"]);
    document.querySelectorAll("a")[1]!.click();
    expect(current()).toEqual(["Café"]);
  });

  it("leaves aria-current to the framework when asked", () => {
    const onActiveChange = vi.fn();
    createTableOfContentsController(nav(), { reflectActive: false, onActiveChange });
    notify({ intro: true });
    expect(onActiveChange).toHaveBeenCalledWith("intro");
    expect(current()).toEqual([]);
  });

  it("restores links on destroy and works without IntersectionObserver", () => {
    const enhanced = initDesignSystem(document);
    notify({ intro: true });
    expect(current()).toEqual(["Intro"]);
    enhanced.destroy();
    expect(current()).toEqual([]);
    expect(disconnect).toHaveBeenCalledOnce();

    vi.stubGlobal("IntersectionObserver", undefined);
    const controller = createTableOfContentsController(nav());
    expect(controller.getActiveId()).toBeNull();
    controller.destroy();
  });
});
