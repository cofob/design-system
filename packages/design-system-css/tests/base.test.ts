import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTableOfContentsController } from "../src/index.js";

let observers: { rootMargin: string | undefined; notify: (id: string) => void }[];
const disconnect = vi.fn();
let clientHeight = 500;

beforeEach(() => {
  observers = [];
  clientHeight = 500;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        observers.push({
          rootMargin: options?.rootMargin,
          notify: (id) =>
            callback(
              [
                { target: document.getElementById(id)!, isIntersecting: true },
              ] as unknown as IntersectionObserverEntry[],
              this as unknown as IntersectionObserver,
            ),
        });
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  document.body.innerHTML = `
    <div id="side" style="overflow-y: auto"><nav><a href="#one">One</a><a href="#two">Two</a></nav></div>
    <main><h2 id="one"></h2><h2 id="two"></h2></main>`;
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 5000 });
  Object.defineProperty(document.documentElement, "clientHeight", {
    configurable: true,
    get: () => clientHeight,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  disconnect.mockClear();
  document.body.innerHTML = "";
  Reflect.deleteProperty(document.documentElement, "scrollHeight");
  Reflect.deleteProperty(document.documentElement, "clientHeight");
});

const nav = () => document.querySelector<HTMLElement>("nav")!;

describe("table of contents and the scroll offset", () => {
  it("moves the reading line below a large scroll offset and follows the window height", () => {
    const original = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
      const style = original(element);
      if (element === document.documentElement) {
        Object.defineProperty(style, "scrollPaddingTop", { configurable: true, value: "200px" });
      }
      return style;
    });
    const controller = createTableOfContentsController(nav());
    expect(observers.at(-1)?.rootMargin).toBe("1000000px 0px -299px 0px");
    window.dispatchEvent(new Event("resize"));
    expect(observers).toHaveLength(1);
    clientHeight = 1000;
    window.dispatchEvent(new Event("resize"));
    expect(observers.at(-1)?.rootMargin).toBe("1000000px 0px -70% 0px");
    expect(disconnect).toHaveBeenCalledOnce();
    controller.destroy();
    clientHeight = 500;
    window.dispatchEvent(new Event("resize"));
    expect(observers).toHaveLength(2);
  });

  it("scrolls the side column to the current link", () => {
    const side = document.querySelector<HTMLElement>("#side")!;
    Object.defineProperty(side, "scrollHeight", { value: 400 });
    Object.defineProperty(side, "clientHeight", { value: 100 });
    vi.spyOn(side, "getBoundingClientRect").mockReturnValue({ top: 0, bottom: 100 } as DOMRect);
    vi.spyOn(nav().querySelectorAll("a")[1]!, "getBoundingClientRect").mockReturnValue({
      top: 230,
      bottom: 250,
    } as DOMRect);
    const controller = createTableOfContentsController(nav());
    observers[0]!.notify("two");
    expect(side.scrollTop).toBe(150);
    controller.destroy();
  });
});
