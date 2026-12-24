import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createAccordionController,
  createDialogController,
  createMenuController,
  createNavbarController,
  createPopoverController,
  createTabsController,
  createThemeController,
  createToastController,
  createTooltipController,
  findTypeaheadMatch,
  getThemeScript,
  initDesignSystem,
} from "../src/index.js";

const storage = { getItem: vi.fn((_key: string): string | null => null), setItem: vi.fn() };

beforeEach(() => {
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
});

afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-theme");
  vi.useRealTimers();
});

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (target: EventTarget, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

describe("overlay controllers", () => {
  it("closes stacked popovers one Escape at a time, whatever order they were created in", () => {
    document.body.innerHTML = `
      <button id="a">A</button>
      <div id="outer"><button id="b">B</button><div id="inner"><button>Inside</button></div></div>`;
    const inner = createPopoverController(find("#inner"), { triggers: find("#b") });
    const outer = createPopoverController(find("#outer"), { triggers: find("#a") });
    inner.open();
    outer.open();

    press(document.body, "Escape", { isComposing: true });
    expect([outer.isOpen(), inner.isOpen()]).toEqual([true, true]);
    expect(press(document.body, "Escape").defaultPrevented).toBe(true);
    expect([outer.isOpen(), inner.isOpen()]).toEqual([true, false]);
    press(document.body, "Escape");
    expect(outer.isOpen()).toBe(false);
    expect(press(document.body, "Escape").defaultPrevented).toBe(false);
    inner.destroy();
    outer.destroy();
  });

  it("reports a reopened dialog when the close event of the platform is late", () => {
    document.body.innerHTML = `<dialog id="dialog"><button>Inside</button></dialog>`;
    const dialog = find<HTMLDialogElement>("#dialog");
    const changes: boolean[] = [];
    const controller = createDialogController(dialog, { onOpenChange: (open) => changes.push(open) });
    controller.open();
    dialog.removeAttribute("open");
    controller.open();
    dialog.dispatchEvent(new Event("close"));
    expect(changes).toEqual([true, false, true]);
    expect(dialog.dataset.state).toBe("open");
    controller.destroy();
  });

  it("does not let a destroyed or removed surface keep Escape", () => {
    document.body.innerHTML = `<div id="one"></div><div id="two"></div><div id="three"></div>`;
    const one = createPopoverController(find("#one"));
    const two = createPopoverController(find("#two"));
    const three = createPopoverController(find("#three"));
    one.open();
    two.open();
    three.open();
    three.destroy();
    find("#two").remove();
    press(document.body, "Escape");
    expect(one.isOpen()).toBe(false);
    one.destroy();
    two.destroy();
  });

  it("keeps a navbar open when Escape belongs to a menu inside it", () => {
    document.body.innerHTML = `
      <nav id="nav"><button class="cf-navbar__menu-trigger">Menu</button>
        <button id="trigger">Account</button><div id="menu" role="menu"><button role="menuitem">Profile</button></div>
      </nav>`;
    const navbar = createNavbarController(find("#nav"));
    const menu = createMenuController(find("#menu"), { trigger: find("#trigger") });
    navbar.open();
    menu.open();
    press(find("[role=menuitem]"), "Escape");
    expect([navbar.isOpen(), menu.isOpen()]).toEqual([true, false]);
    press(document.body, "Escape");
    expect(navbar.isOpen()).toBe(false);
    menu.destroy();
    navbar.destroy();
  });

  it("does not take focus from an element that the user or an item handler focused", async () => {
    document.body.innerHTML = `
      <button id="trigger">Menu</button><input id="field">
      <div id="menu" role="menu"><button role="menuitem">Rename</button></div>`;
    const menu = createMenuController(find("#menu"), { trigger: find("#trigger") });
    find("[role=menuitem]").addEventListener("click", () => find("#field").focus());
    find("#trigger").focus();
    menu.open();
    await Promise.resolve();
    find("[role=menuitem]").click();
    await Promise.resolve();
    expect(menu.isOpen()).toBe(false);
    expect(document.activeElement).toBe(find("#field"));
    menu.destroy();
  });

  it("closes only the dialog that owns the close button", () => {
    document.body.innerHTML = `
      <dialog id="outer"><dialog id="inner"><button data-cf-dialog-close="done">Done</button></dialog></dialog>`;
    const outer = createDialogController(find<HTMLDialogElement>("#outer"));
    const inner = createDialogController(find<HTMLDialogElement>("#inner"));
    outer.open();
    inner.open();
    find("[data-cf-dialog-close]").click();
    expect([outer.isOpen(), inner.isOpen()]).toEqual([true, false]);
    inner.destroy();
    outer.destroy();
  });

  it("keeps the focus that showModal gave to an autofocus field", async () => {
    document.body.innerHTML = `<dialog id="dialog"><button>Close</button><input id="field"></dialog>`;
    const dialog = find<HTMLDialogElement>("#dialog");
    Object.defineProperty(dialog, "showModal", {
      value: () => {
        dialog.setAttribute("open", "");
        find("#field").focus();
      },
    });
    const controller = createDialogController(dialog);
    controller.open();
    await Promise.resolve();
    expect(document.activeElement).toBe(find("#field"));
    controller.destroy();
  });

  it("connects every trigger of one menu, and triggers inside a shadow root", async () => {
    document.body.innerHTML = `
      <button data-cf-menu-trigger="menu">One</button><button data-cf-menu-trigger="menu">Two</button>
      <div id="menu" role="menu"><button role="menuitem">Item</button></div><div id="host"></div>`;
    const menu = createMenuController(find("#menu"));
    const second = document.querySelectorAll<HTMLElement>("[data-cf-menu-trigger]")[1]!;
    expect(second.getAttribute("aria-haspopup")).toBe("menu");
    second.click();
    expect(menu.isOpen()).toBe(true);
    menu.destroy();
    expect(second.getAttributeNames()).toEqual(["data-cf-menu-trigger"]);

    const shadow = find("#host").attachShadow({ mode: "open" });
    shadow.innerHTML = `<button data-cf-popover-trigger="pop">Open</button><div id="pop"><button id="in">In</button></div>`;
    const popover = createPopoverController(shadow.querySelector<HTMLElement>("#pop")!);
    shadow.querySelector<HTMLElement>("button")!.click();
    expect(popover.isOpen()).toBe(true);
    shadow.querySelector("#in")!.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    expect(popover.isOpen()).toBe(true);
    shadow.querySelector<HTMLElement>("#in")!.focus();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    expect(popover.isOpen()).toBe(false);
    await vi.waitFor(() => expect(shadow.activeElement).toBe(shadow.querySelector("button")));
    popover.destroy();
  });

  it("prevents navigation from a disabled menu link", () => {
    document.body.innerHTML = `<div id="menu" role="menu"><a href="#gone" role="menuitem" aria-disabled="true">Gone</a></div>`;
    const menu = createMenuController(find("#menu"));
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    find("a").dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    menu.destroy();
  });

  it("matches typeahead by cycling repeated characters and refining longer queries", () => {
    const labels = ["Alpha", "Delete", " Deploy", "Duplicate"];
    expect(findTypeaheadMatch(labels, "d", 0)).toBe(1);
    expect(findTypeaheadMatch(labels, "dd", 1)).toBe(2);
    expect(findTypeaheadMatch(labels, "D", 3)).toBe(1);
    expect(findTypeaheadMatch(labels, "de", 1)).toBe(1);
    expect(findTypeaheadMatch(labels, "dep", 1)).toBe(2);
    expect(findTypeaheadMatch(labels, "x", 1)).toBe(-1);
    expect(findTypeaheadMatch([], "x", -1)).toBe(-1);
  });

  it("restores authored tab markup, honours an authored selection, and skips nested tabs", () => {
    const markup = `
      <div role="tablist"><button role="tab" data-value="a">A</button><button role="tab" data-value="b" aria-selected="true">B</button></div>
      <div role="tabpanel">Panel A</div>
      <div role="tabpanel">Panel B<div data-cf-tabs id="nested"><div role="tablist"><button role="tab" id="n">N</button></div><div role="tabpanel">Nested</div></div></div>`;
    document.body.innerHTML = `<div id="tabs" data-cf-tabs>${markup}</div>`;
    const root = find("#tabs");
    const before = root.outerHTML;
    const controller = createTabsController(root);
    expect(controller.getValue()).toBe("b");
    expect(find("#n").hasAttribute("tabindex")).toBe(false);
    controller.setValue("a");
    controller.destroy();
    expect(root.outerHTML).toBe(before);
  });

  it("reads the tab orientation from the markup", () => {
    document.body.innerHTML = `<div id="tabs" data-orientation="vertical"><div role="tablist"><button role="tab" id="a">A</button><button role="tab" id="b">B</button></div></div>`;
    const controller = createTabsController(find("#tabs"));
    expect(find("[role=tablist]").getAttribute("aria-orientation")).toBe("vertical");
    find("#a").focus();
    press(find("#a"), "ArrowDown");
    expect(document.activeElement).toBe(find("#b"));
    controller.destroy();
  });

  it("keeps one tab reachable when the requested tab is disabled or unknown", () => {
    for (const defaultValue of ["off", "missing"]) {
      document.body.innerHTML = `<div id="tabs"><button role="tab" data-value="off" disabled>Off</button><button role="tab" data-value="on">On</button></div>`;
      const controller = createTabsController(find("#tabs"), { defaultValue });
      expect(controller.getValue()).toBe("on");
      expect(find("[data-value=on]").tabIndex).toBe(0);
      controller.destroy();
    }
  });

  it("leaves nested details alone and reports each accordion change once", async () => {
    document.body.innerHTML = `
      <div id="accordion">
        <details id="a" open><summary>A</summary><details id="nested"><summary>Nested</summary></details></details>
        <details id="b"><summary>B</summary></details>
        <details id="c"><summary aria-disabled="true">C</summary></details>
      </div>`;
    const onValueChange = vi.fn();
    const controller = createAccordionController(find("#accordion"), { onValueChange });
    const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
    await settle();
    find<HTMLDetailsElement>("#nested").open = true;
    await settle();
    expect(find<HTMLDetailsElement>("#a").open).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();

    find<HTMLDetailsElement>("#b").open = true;
    await settle();
    expect(onValueChange.mock.calls).toEqual([[["b"]]]);
    controller.setValues(["a"]);
    await settle();
    expect(onValueChange.mock.calls).toEqual([[["b"]], [["a"]]]);

    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    find("#c summary").dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    press(find("#a summary"), "End");
    expect(document.activeElement).toBe(find("#b summary"));
    controller.destroy();
    expect(find("#a").hasAttribute("data-state")).toBe(false);
  });

  it("dismisses a hovered tooltip with Escape from anywhere and restores its markup", () => {
    document.body.innerHTML = `<button id="trigger">?</button><span id="tip">Help</span>`;
    const before = find("#tip").outerHTML;
    const controller = createTooltipController(find("#tip"), { triggers: find("#trigger"), delay: 0 });
    find("#trigger").dispatchEvent(new MouseEvent("mouseenter"));
    expect(controller.isOpen()).toBe(true);
    press(document.body, "Escape");
    expect(controller.isOpen()).toBe(false);
    controller.destroy();
    for (const name of ["data-state", "style"]) find("#tip").removeAttribute(name);
    expect(find("#tip").outerHTML).toBe(before);
  });

  it("never expires an infinite toast, and holds a focused one", () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<button id="elsewhere"></button><div id="viewport" class="mine"></div>`;
    const viewport = find("#viewport");
    const controller = createToastController(viewport);
    controller.toast({ id: "forever", title: "Forever", duration: Infinity });
    controller.toast({ id: "short", title: "Short", duration: 100 });
    const short = viewport.querySelector<HTMLElement>('[data-cf-toast-id="short"]')!;
    short.querySelector("button")!.focus();
    vi.advanceTimersByTime(5000);
    expect(short.isConnected).toBe(true);
    find("#elsewhere").focus();
    vi.advanceTimersByTime(1000);
    expect(short.isConnected).toBe(false);
    expect(viewport.textContent).toContain("Forever");
    controller.destroy();
    expect(viewport.outerHTML).toBe('<div id="viewport" class="mine"></div>');
  });

  it("follows theme changes from other tabs without writing them back", () => {
    const listener = vi.fn();
    const theme = createThemeController({ defaultPreference: "light" });
    theme.subscribe(listener);
    const change = (key: string | null, newValue: string | null) =>
      window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
    change("other", "dark");
    expect(theme.getPreference()).toBe("light");
    change("cf-theme", "dark");
    expect(theme.getPreference()).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    change(null, null);
    expect(theme.getPreference()).toBe("light");
    expect(listener).toHaveBeenCalledTimes(3);
    expect(storage.setItem).not.toHaveBeenCalled();
    theme.destroy();
    change("cf-theme", "dark");
    expect(theme.getPreference()).toBe("light");
  });

  it("paints the provider default when nothing is stored or storage is denied", () => {
    const run = (script: string) => new Function(script)();
    run(getThemeScript("cf-theme", "dark"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    document.documentElement.removeAttribute("data-theme");
    storage.getItem.mockImplementationOnce(() => {
      throw new Error("denied");
    });
    run(getThemeScript("cf-theme", "dark"));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("keeps generated theme labels live after destroy and a second init", () => {
    document.body.innerHTML = `<button id="cycle" data-cf-theme-toggle></button><button id="dark" data-cf-theme-toggle data-theme-value="dark"></button>`;
    initDesignSystem().destroy();
    expect(find("#cycle").hasAttribute("aria-label")).toBe(false);
    const system = initDesignSystem();
    expect(find("#dark").getAttribute("aria-label")).toBe("Dark theme");
    find("#dark").click();
    expect(find("#cycle").getAttribute("aria-label")).toBe("Dark theme. Switch to System theme.");
    expect(find("#cycle").hasAttribute("aria-pressed")).toBe(false);
    expect(find("#dark").getAttribute("aria-pressed")).toBe("true");
    find("#cycle").click();
    expect(find("#dark").getAttribute("aria-pressed")).toBe("false");
    system.destroy();
    expect(find("#dark").hasAttribute("aria-pressed")).toBe(false);
  });

  it("exposes the toast controllers that it creates", () => {
    document.body.innerHTML = `<div id="one" data-cf-toast-viewport></div><div id="two" data-cf-toast-viewport></div>`;
    const system = initDesignSystem();
    system.getToastController()!.toast({ title: "First" });
    system.getToastController(find("#two"))!.toast({ title: "Second" });
    expect(find("#one").textContent).toContain("First");
    expect(find("#two").textContent).toContain("Second");
    expect(system.getToastController(document.body)).toBeNull();
    system.destroy();
    expect(system.getToastController()).toBeNull();
    expect(initDesignSystem(null).getToastController()).toBeNull();
  });
});
