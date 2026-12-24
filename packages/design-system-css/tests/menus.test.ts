import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createButtonTooltipController,
  createContextMenuController,
  createMenuBarController,
  formatShortcut,
  getAriaKeyShortcuts,
  getContextMenuPosition,
  getShortcutKeys,
  initDesignSystem,
} from "../src/index.js";

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (key: string) =>
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
const contextMenu = (target: Element, init: MouseEventInit = { button: 2, clientX: 30, clientY: 40 }) => {
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};
const setPlatform = (platform: string) =>
  Object.defineProperty(navigator, "platform", { configurable: true, value: platform });

beforeEach(() => {
  document.body.innerHTML = "";
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "platform");
  document.documentElement.removeAttribute("dir");
});

describe("shortcuts", () => {
  it.each([
    ["mod+d", "Ctrl+D", "⌘D"],
    ["mod+shift+arrowup", "Ctrl+Shift+↑", "⌘⇧↑"],
    ["mod++", "Ctrl++", "⌘+"],
    ["Ctrl+C", "Ctrl+C", "Ctrl+C"],
    ["Delete", "Delete", "Delete"],
    ["⌘K", "⌘K", "⌘K"],
  ])("formats %s", (shortcut, other, apple) => {
    expect(formatShortcut(shortcut)).toBe(other);
    expect(formatShortcut(shortcut, true)).toBe(apple);
  });

  it("names the keys and the aria value", () => {
    expect(getShortcutKeys("mod+shift+p", true)).toEqual(["⌘", "⇧", "P"]);
    expect(getAriaKeyShortcuts("mod+shift+d")).toBe("Control+Shift+D Meta+Shift+D");
    expect(getAriaKeyShortcuts("F2")).toBe("F2");
    expect(getAriaKeyShortcuts("mod++")).toBe("Control+Plus Meta+Plus");
  });

  it("replaces the keys in HTML on Apple platforms and restores them", () => {
    setPlatform("MacIntel");
    document.body.innerHTML = `
      <kbd id="text" data-cf-shortcut="mod+s">Ctrl+S</kbd>
      <kbd id="keys" class="cf-kbd" data-cf-shortcut="mod+k"><span class="cf-visually-hidden">Control K</span
        ><kbd class="cf-kbd__key">Ctrl</kbd><kbd class="cf-kbd__key">K</kbd></kbd>`;
    const controller = initDesignSystem();
    expect(find("#text").textContent).toBe("⌘S");
    expect([...document.querySelectorAll(".cf-kbd__key")].map((key) => key.textContent)).toEqual(["⌘", "K"]);
    expect(find(".cf-visually-hidden").textContent).toBe("Command K");
    controller.destroy();
    expect(find("#text").textContent).toBe("Ctrl+S");
    expect(find(".cf-kbd__key").textContent).toBe("Ctrl");
  });
});

describe("context menu", () => {
  const markup = `
    <button id="area" data-cf-context-menu-trigger="menu">Area <input id="field" /></button>
    <div id="menu" class="cf-menu" role="menu" data-cf-context-menu>
      <button role="menuitem">Rename</button>
      <button role="menuitem" aria-haspopup="menu" aria-expanded="false">Move</button>
      <div class="cf-menu" role="menu"><button role="menuitem" id="work">Work</button></div>
    </div>`;

  it("opens at the pointer, returns the focus, and restores the markup", () => {
    document.body.innerHTML = markup;
    const before = document.body.innerHTML;
    const controller = initDesignSystem();
    const menu = find("#menu");
    find("#area").focus();
    expect(contextMenu(find("#area")).defaultPrevented).toBe(true);
    expect(menu.dataset.state).toBe("open");
    expect(document.activeElement?.textContent).toBe("Rename");
    press("ArrowDown");
    press("ArrowRight");
    expect(document.activeElement).toBe(find("#work"));
    press("Escape");
    expect(document.activeElement?.textContent).toBe("Move");
    press("Escape");
    expect(menu.dataset.state).toBe("closed");
    expect(document.activeElement).toBe(find("#area"));

    contextMenu(find("#area"));
    press("ArrowDown");
    press("ArrowRight");
    find("#work").click();
    expect(menu.dataset.state).toBe("closed");
    expect(document.activeElement).toBe(find("#area"));
    controller.destroy();
    expect(document.body.innerHTML).toBe(before);
    expect(contextMenu(find("#area")).defaultPrevented).toBe(false);
  });

  it("keeps the menu of the browser in text fields and after preventDefault", () => {
    document.body.innerHTML = markup;
    const controller = initDesignSystem();
    expect(contextMenu(find("#field")).defaultPrevented).toBe(false);
    find("#area").addEventListener("contextmenu", (event) => event.preventDefault(), { capture: true });
    contextMenu(find("#area"));
    expect(find("#menu").dataset.state).not.toBe("open");
    controller.destroy();
  });

  it("opens from code and reports the position when it closes", () => {
    document.body.innerHTML = markup;
    const onPositionChange = vi.fn();
    const controller = createContextMenuController(find("#menu"), { onPositionChange });
    controller.open({ x: 5, y: 6 });
    expect(controller.isOpen()).toBe(true);
    window.dispatchEvent(new Event("resize"));
    expect(controller.isOpen()).toBe(false);
    expect(onPositionChange.mock.calls).toEqual([[null]]);
    controller.destroy();
  });

  it("uses the element after the menu key", () => {
    document.body.innerHTML = markup;
    const area = find("#area");
    area.getBoundingClientRect = () => new DOMRect(10, 20, 100, 30);
    const positions: unknown[] = [];
    area.addEventListener("contextmenu", (event) => positions.push(getContextMenuPosition(event)));
    contextMenu(area);
    contextMenu(area, { button: -1, clientX: 60, clientY: 35 });
    area.getBoundingClientRect = () => new DOMRect(10, 20, 100, 300);
    contextMenu(area, { button: -1, clientX: 60, clientY: 170 });
    expect(positions).toEqual([
      { x: 30, y: 40 },
      { x: 10, y: 50 },
      { x: 60, y: 170 },
    ]);
  });
});

describe("menu bar", () => {
  const markup = `
    <div id="bar" role="menubar">
      <button id="file" role="menuitem" aria-haspopup="menu" aria-expanded="false">File</button>
      <div class="cf-menu" role="menu"><button role="menuitem" id="new">New</button></div>
      <button id="off" role="menuitem" disabled>Off</button>
      <button id="edit" role="menuitem" aria-haspopup="menu" aria-expanded="false">Edit</button>
      <div class="cf-menu" role="menu"><button role="menuitem" id="undo">Undo</button></div>
      <a id="help" role="menuitem" href="#help">Help</a>
    </div>`;

  it("has one tab stop and moves the open menu with the arrow keys", () => {
    document.body.innerHTML = markup;
    const before = document.body.innerHTML;
    const controller = createMenuBarController(find("#bar"));
    expect([...document.querySelectorAll("[tabindex='0']")].map(({ id }) => id)).toEqual(["file"]);
    find("#file").focus();
    press("ArrowRight");
    expect(document.activeElement).toBe(find("#edit"));
    press("ArrowDown");
    expect(document.activeElement).toBe(find("#undo"));
    press("ArrowLeft");
    expect(document.activeElement).toBe(find("#new"));
    expect(find("#edit").getAttribute("aria-expanded")).toBe("false");
    press("ArrowLeft");
    expect(document.activeElement).toBe(find("#help"));
    expect(find("#file").getAttribute("aria-expanded")).toBe("false");
    press("f");
    expect(document.activeElement).toBe(find("#file"));
    controller.destroy();
    expect(document.body.innerHTML).toBe(before);
  });

  it("mirrors the arrow keys in right-to-left text", () => {
    document.body.innerHTML = markup;
    document.documentElement.dir = "rtl";
    find("#bar").style.direction = "rtl";
    const controller = createMenuBarController(find("#bar"));
    find("#file").focus();
    press("ArrowLeft");
    expect(document.activeElement).toBe(find("#edit"));
    controller.destroy();
  });

  it("closes after a press outside and after the focus leaves", () => {
    document.body.innerHTML = `${markup}<button id="outside">Outside</button>`;
    const controller = createMenuBarController(find("#bar"));
    find("#file").click();
    expect(find("#file").getAttribute("aria-expanded")).toBe("true");
    find("#outside").dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    expect(find("#file").getAttribute("aria-expanded")).toBe("false");
    find("#file").click();
    find("#outside").focus();
    expect(find("#file").getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(find("#outside"));
    controller.destroy();
  });
});

describe("button tooltip", () => {
  it("shows the name and the shortcut, and keeps the accessible name", () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<button aria-label="Duplicate" data-shortcut="mod+d">x</button>`;
    const button = find("button");
    const before = button.outerHTML;
    const controller = createButtonTooltipController(button, { placement: "bottom" });
    button.dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(400);
    expect(find(".cf-button-tooltip")).toBeNull();
    vi.advanceTimersByTime(100);
    const tooltip = find(".cf-button-tooltip");
    expect(tooltip.textContent).toBe("DuplicateCtrl+D");
    expect(tooltip.getAttribute("aria-hidden")).toBe("true");
    expect(tooltip.dataset.placement).toBe("bottom");
    button.dispatchEvent(new Event("pointerdown"));
    expect(find(".cf-button-tooltip")).toBeNull();
    controller.destroy();
    expect(button.outerHTML).toBe(before);
  });

  it("stays away from an open menu and a disabled button", () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<button aria-label="More" aria-expanded="true"></button>`;
    const button = find<HTMLButtonElement>("button");
    const controller = createButtonTooltipController(button);
    button.dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(600);
    button.setAttribute("aria-expanded", "false");
    button.disabled = true;
    button.dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(600);
    expect(find(".cf-button-tooltip")).toBeNull();
    controller.destroy();
  });
});
