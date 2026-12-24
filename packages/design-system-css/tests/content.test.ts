// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createLightboxController,
  getBadgeName,
  getBadgeText,
  initDesignSystem,
  type LightboxController,
} from "../src/index.js";

describe("badge", () => {
  it("shows counts up to 99, a dot, or nothing", () => {
    expect([3, 99, 100, true, 0, -1, Number.NaN, false, undefined].map(getBadgeText)).toEqual([
      "3",
      "99",
      "99+",
      "",
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it("adds the badge to the accessible name", () => {
    expect(getBadgeName("Inbox", 120)).toBe("Inbox, 99+");
    expect(getBadgeName("Inbox", true)).toBe("Inbox, new");
    expect(getBadgeName("Inbox", 2, "2 unread")).toBe("Inbox, 2 unread");
    expect(getBadgeName("Inbox", 0, "0 unread")).toBe("Inbox");
    expect(getBadgeName("", 2)).toBe("2");
  });
});

describe("lightbox controller", () => {
  let root: HTMLElement;
  let controller: LightboxController | undefined;
  const dialog = () => document.querySelector<HTMLDialogElement>(".cf-lightbox__dialog")!;
  const link = (index: number) => root.querySelectorAll<HTMLAnchorElement>("a:has(img)")[index]!;
  const image = () => dialog().querySelector<HTMLImageElement>("img")!;
  const press = (key: string) =>
    dialog().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  const click = (element: Element, init: MouseEventInit = {}) => {
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
    element.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    document.body.innerHTML = `
      <div data-cf-lightbox data-label="Photos">
        <a href="#text">Text</a>
        <figure><a href="/1.jpg"><img alt="One"></a><figcaption>First
          <b>photo</b></figcaption></figure>
        <figure>
          <a href="/2.jpg"><img alt="Two"></a>
          <a href="/3.jpg" aria-label="Three"><img alt=""></a>
          <figcaption>Both</figcaption>
        </figure>
      </div>`;
    root = document.querySelector("[data-cf-lightbox]")!;
  });
  afterEach(() => {
    controller?.destroy();
    controller = undefined;
  });

  it("opens the full image with its name, caption, and position", () => {
    const onIndexChange = vi.fn();
    controller = createLightboxController(root, { onIndexChange });
    expect(dialog()).toBeNull();
    expect(click(link(0)).defaultPrevented).toBe(true);
    expect(dialog().open).toBe(true);
    expect(dialog().getAttribute("aria-label")).toBe("Photos");
    expect(image().src).toMatch(/\/1\.jpg$/u);
    expect(image().alt).toBe("One");
    expect(dialog().querySelector(".cf-lightbox__caption")?.textContent).toBe("First photo");
    expect(dialog().querySelector(".cf-lightbox__counter")?.textContent).toBe("1 / 3");
    press("ArrowRight");
    expect(image().alt).toBe("Two");
    expect(dialog().querySelector<HTMLElement>(".cf-lightbox__caption")?.hidden).toBe(true);
    press("ArrowRight");
    expect(image().alt).toBe("Three");
    press("ArrowRight");
    expect(onIndexChange.mock.calls).toEqual([[0], [1], [2], [0]]);
  });

  it("leaves other links and modified clicks to the browser", () => {
    controller = createLightboxController(root);
    root.addEventListener("click", (event) => event.preventDefault());
    click(link(0), { ctrlKey: true });
    click(root.querySelector("a")!);
    expect(controller.getIndex()).toBeNull();
  });

  it("reports closing once, and does not report setIndex", () => {
    const onIndexChange = vi.fn();
    controller = createLightboxController(root, { onIndexChange });
    controller.setIndex(9);
    expect(controller.getIndex()).toBe(2);
    controller.setIndex(null);
    expect(dialog().hasAttribute("open")).toBe(false);
    expect(onIndexChange).not.toHaveBeenCalled();
    controller.setIndex(1);
    click(dialog().querySelector(".cf-lightbox__close")!);
    expect(onIndexChange.mock.calls).toEqual([[null]]);
    expect(controller.getIndex()).toBeNull();
  });

  it("removes the dialog and returns focus on destroy", () => {
    const system = initDesignSystem();
    click(link(1));
    expect(dialog().hasAttribute("open")).toBe(true);
    system.destroy();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(link(1));
    root.addEventListener("click", (event) => event.preventDefault());
    click(link(1));
    expect(dialog()).toBeNull();
  });

  it("skips roots that an adapter manages", () => {
    root.dataset.cfLightboxManaged = "true";
    const system = initDesignSystem();
    root.addEventListener("click", (event) => event.preventDefault());
    click(link(0));
    expect(dialog()).toBeNull();
    system.destroy();
  });
});
