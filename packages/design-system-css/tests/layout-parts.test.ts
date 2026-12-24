import { afterEach, expect, it, vi } from "vitest";
import { createStatusBarController } from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("StatusBar makes items without space inert, and gives them back", () => {
  let update = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        update = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  document.body.innerHTML = `<div><div><a href="#a">A</a><a href="#b">B</a><a href="#c" inert>C</a></div></div>`;
  const [first, second, third] = document.querySelectorAll("a");
  let wrapped = true;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const top = wrapped && this !== first && this instanceof HTMLAnchorElement ? 24 : 0;
    return { top, bottom: top + 24 } as DOMRect;
  });
  const controller = createStatusBarController(document.body.firstElementChild as HTMLElement);
  update();
  expect(first!.hasAttribute("inert")).toBe(false);
  expect(second!.hasAttribute("inert")).toBe(true);
  wrapped = false;
  update();
  expect(second!.hasAttribute("inert")).toBe(false);
  // The page set this one.
  expect(third!.hasAttribute("inert")).toBe(true);
  wrapped = true;
  update();
  controller.destroy();
  expect(second!.hasAttribute("inert")).toBe(false);
  expect(third!.hasAttribute("inert")).toBe(true);
});
