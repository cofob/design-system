import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCommandPaletteController,
  getAriaKeyShortcuts,
  initDesignSystem,
  matchesCommand,
} from "../src/index.js";

beforeEach(() => {
  document.body.innerHTML = `
    <button id="trigger" data-cf-command-palette-trigger="palette">Open</button>
    <dialog id="palette" data-cf-command-palette data-shortcut="mod+k">
      <input data-cf-command-palette-input>
      <button data-cf-command-palette-close>Close</button>
      <div data-cf-command-palette-list>
        <div role="group">
          <a href="#docs" role="option" data-value="docs" data-keywords="guide">Docs</a>
        </div>
        <div role="group">
          <button type="button" role="option" data-value="draft">New draft</button>
          <button type="button" role="option" data-value="archive" aria-disabled="true">Archive</button>
          <button type="button" role="option" data-value="link">Copy link</button>
        </div>
      </div>
      <div data-cf-command-palette-status data-empty-label="Nothing"></div>
    </dialog>`;
});
afterEach(() => {
  document.body.innerHTML = "";
});

const dialog = () => document.querySelector("dialog")!;
const input = () => document.querySelector("input")!;
const active = () => document.querySelector<HTMLElement>("[data-active]")?.dataset.value;
function press(target: EventTarget, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe("command search and shortcuts", () => {
  it("matches every word in any field and ignores case and accents", () => {
    const command = { id: "x", label: "Créer un post", description: "Empty", keywords: ["new", "draft"] };
    expect(matchesCommand(command, "")).toBe(true);
    expect(matchesCommand(command, "  CREER draft ")).toBe(true);
    expect(matchesCommand(command, "creer missing")).toBe(false);
  });

  it("formats aria-keyshortcuts", () => {
    expect(getAriaKeyShortcuts("mod+k")).toBe("Control+K Meta+K");
    expect(getAriaKeyShortcuts("ctrl+shift+p")).toBe("Control+Shift+P");
    expect(getAriaKeyShortcuts("/")).toBe("/");
  });
});

describe("command palette controller", () => {
  it("navigates enabled commands and filters groups", () => {
    const controller = createCommandPaletteController(dialog());
    document.getElementById("trigger")!.click();
    expect(controller.isOpen()).toBe(true);
    expect(active()).toBe("docs");
    expect(input().getAttribute("aria-activedescendant")).toBe(
      document.querySelector("[data-value='docs']")!.id,
    );
    press(input(), "ArrowDown");
    press(input(), "ArrowDown");
    expect(active()).toBe("link");
    press(input(), "ArrowDown");
    expect(active()).toBe("docs");
    press(input(), "End");
    expect(active()).toBe("link");
    press(input(), "Home");
    expect(active()).toBe("docs");

    controller.setQuery("draft");
    expect(active()).toBe("draft");
    expect(document.querySelectorAll<HTMLElement>("[role='group']")[0]!.hidden).toBe(true);
    controller.setQuery("archive");
    expect(active()).toBeUndefined();
    expect(input().getAttribute("aria-expanded")).toBe("true");
    controller.setQuery("zzz");
    expect(document.querySelector("[data-cf-command-palette-status]")!.textContent).toBe("Nothing");
    expect(input().getAttribute("aria-expanded")).toBe("false");
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("closes before it runs the active command and ignores disabled ones", async () => {
    const onSelect = vi.fn(() => expect(dialog().open).toBe(false));
    const onClick = vi.fn();
    document.querySelector("[data-value='draft']")!.addEventListener("click", onClick);
    const controller = createCommandPaletteController(dialog(), { onSelect });
    controller.open();
    press(input(), "ArrowDown");
    press(input(), "Enter");
    await Promise.resolve();
    await Promise.resolve();
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("draft", expect.any(HTMLButtonElement));
    expect(onClick).toHaveBeenCalledOnce();

    controller.open();
    document.querySelector<HTMLElement>("[data-value='archive']")!.click();
    expect(controller.isOpen()).toBe(true);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("leaves keys that belong to an input method alone", () => {
    const controller = createCommandPaletteController(dialog());
    controller.open();
    expect(press(input(), "Enter", { isComposing: true }).defaultPrevented).toBe(false);
    expect(press(input(), "ArrowDown", { keyCode: 229 }).defaultPrevented).toBe(false);
    expect(active()).toBe("docs");
    expect(controller.isOpen()).toBe(true);
  });

  it("toggles with the shortcut unless the key was handled or another modal is open", () => {
    const controller = createCommandPaletteController(dialog());
    expect(press(document.body, "k").defaultPrevented).toBe(false);
    expect(press(document.body, "k", { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    expect(press(document.body, "k", { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(controller.isOpen()).toBe(true);
    press(document.body, "k", { ctrlKey: true });
    expect(controller.isOpen()).toBe(false);
    // Non-Latin layouts report another character for the same physical key.
    press(document.body, "л", { ctrlKey: true, code: "KeyK" });
    expect(controller.isOpen()).toBe(true);
    controller.close();

    document.body.addEventListener("keydown", (event) => event.preventDefault(), { once: true });
    press(document.body, "k", { ctrlKey: true });
    expect(controller.isOpen()).toBe(false);

    const other = document.body.appendChild(document.createElement("dialog"));
    other.setAttribute("open", "");
    vi.spyOn(other, "matches").mockReturnValue(true);
    press(document.body, "k", { ctrlKey: true });
    expect(controller.isOpen()).toBe(false);
  });

  it("lets a shortcut without a modifier type into fields", () => {
    const controller = createCommandPaletteController(dialog(), { shortcut: "/" });
    const field = document.body.appendChild(document.createElement("input"));
    const checkbox = document.body.appendChild(document.createElement("input"));
    checkbox.type = "checkbox";
    expect(press(field, "/").defaultPrevented).toBe(false);
    expect(controller.isOpen()).toBe(false);
    expect(press(checkbox, "/").defaultPrevented).toBe(true);
    expect(controller.isOpen()).toBe(true);
    expect(press(input(), "/").defaultPrevented).toBe(false);
    expect(controller.isOpen()).toBe(true);
  });

  it("keeps items and groups that the author hid out of the list", () => {
    const [docs, draft] = ["docs", "draft"].map((value) =>
      document.querySelector<HTMLElement>(`[data-value='${value}']`)!,
    );
    docs!.parentElement!.hidden = true;
    draft!.hidden = true;
    const controller = createCommandPaletteController(dialog());
    controller.open();
    expect(active()).toBe("link");
    controller.setQuery("zzz");
    controller.setQuery("");
    expect(docs!.parentElement!.hidden).toBe(true);
    expect(draft!.hidden).toBe(true);
    expect(active()).toBe("link");

    controller.close();
    controller.setQuery("zzz");
    docs!.parentElement!.hidden = false;
    draft!.hidden = false;
    controller.open();
    expect(active()).toBe("docs");
    expect(draft!.hidden).toBe(false);
  });

  it("restores the markup and stops listening on destroy", () => {
    const before = document.body.innerHTML;
    const enhanced = initDesignSystem(document);
    press(document.body, "k", { ctrlKey: true });
    expect(dialog().open).toBe(true);
    enhanced.destroy();
    expect(document.body.innerHTML).toBe(before);
    press(document.body, "k", { ctrlKey: true });
    expect(dialog().open).toBe(false);
  });
});
