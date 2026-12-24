import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCharacterCounterController,
  createPasswordInputController,
  createSearchFieldController,
  initDesignSystem,
} from "../src/index.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("character counter", () => {
  function setup(label = "") {
    document.body.innerHTML = `
      <form><div class="cf-field">
        <input maxlength="20" value="abc">
        <p data-cf-character-counter ${label}>
          <span data-cf-character-counter-value>authored</span>
          <span data-cf-character-counter-status></span>
        </p>
      </div></form>`;
    return {
      input: get<HTMLInputElement>("input"),
      value: get("[data-cf-character-counter-value]"),
      status: get("[data-cf-character-counter-status]"),
    };
  }

  it("counts at once and announces only near the limit after a pause", () => {
    const { input, value, status } = setup();
    createCharacterCounterController(get("[data-cf-character-counter]"));
    expect(value.textContent).toBe("3/20");
    type(input, "a".repeat(17));
    vi.advanceTimersByTime(2000);
    expect(value.textContent).toBe("17/20");
    expect(status.textContent).toBe("");
    type(input, "a".repeat(18));
    vi.advanceTimersByTime(500);
    type(input, "a".repeat(19));
    vi.advanceTimersByTime(900);
    expect(status.textContent).toBe("");
    vi.advanceTimersByTime(100);
    expect(status.textContent).toBe("Characters left: 1");
    type(input, "a");
    vi.advanceTimersByTime(1000);
    expect(status.textContent).toBe("");
  });

  it("follows form reset and script changes, and restores the authored text", () => {
    const { input, value, status } = setup('data-label="Noch frei"');
    const controller = createCharacterCounterController(get("[data-cf-character-counter]"));
    type(input, "a".repeat(20));
    vi.advanceTimersByTime(1000);
    expect(status.textContent).toBe("Noch frei: 0");
    get<HTMLFormElement>("form").reset();
    vi.advanceTimersByTime(0);
    expect(value.textContent).toBe("3/20");
    expect(status.textContent).toBe("");
    input.value = "ab";
    controller.update();
    expect(value.textContent).toBe("2/20");
    controller.destroy();
    type(input, "abcd");
    expect(value.textContent).toBe("authored");
  });
});

describe("password input", () => {
  function setup() {
    document.body.innerHTML = `
      <form><span data-cf-password-input>
        <input type="password" value="secret"><button type="button" data-cf-password-toggle></button>
      </span></form>`;
    return { input: get<HTMLInputElement>("input"), toggle: get<HTMLButtonElement>("button") };
  }

  it("shows the text and keeps the caret", () => {
    const { input, toggle } = setup();
    const controller = createPasswordInputController(get("[data-cf-password-input]"));
    input.focus();
    input.setSelectionRange(2, 4);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    toggle.click();
    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect([input.selectionStart, input.selectionEnd]).toEqual([2, 4]);
    controller.destroy();
    expect(input.type).toBe("password");
    expect(toggle.hasAttribute("aria-pressed")).toBe(false);
  });

  it("hides the text before the submit handlers of the form run", () => {
    const { input, toggle } = setup();
    createPasswordInputController(get("[data-cf-password-input]"));
    toggle.click();
    let submitted = "";
    get("form").addEventListener("submit", (event) => {
      event.preventDefault();
      submitted = input.type;
    });
    get<HTMLFormElement>("form").requestSubmit();
    expect(submitted).toBe("password");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("search field", () => {
  function setup(attributes = "") {
    document.body.innerHTML = `
      <span data-cf-search-field>
        <input type="search" value="tax" ${attributes}><button type="button" data-cf-search-clear></button>
      </span>`;
    return { input: get<HTMLInputElement>("input"), clear: get<HTMLButtonElement>("button") };
  }
  const press = (input: HTMLInputElement, key: string) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    return event;
  };

  it("clears with the button and reports it as user input", () => {
    const { input, clear } = setup();
    const onInput = vi.fn();
    input.addEventListener("input", onInput);
    const controller = createSearchFieldController(get("[data-cf-search-field]"));
    expect(input.placeholder).toBe(" ");
    clear.click();
    expect(input.value).toBe("");
    expect(onInput).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(input);
    controller.destroy();
    expect(input.hasAttribute("placeholder")).toBe(false);
  });

  it("uses Escape only while there is text, and reports Enter", () => {
    const { input } = setup();
    const onSearch = vi.fn();
    createSearchFieldController(get("[data-cf-search-field]"), { onSearch });
    expect(press(input, "Enter").defaultPrevented).toBe(false);
    expect(onSearch).toHaveBeenCalledExactlyOnceWith("tax");
    expect(press(input, "Escape").defaultPrevented).toBe(true);
    expect(input.value).toBe("");
    expect(press(input, "Escape").defaultPrevented).toBe(false);
  });

  it("does not clear a read-only field", () => {
    const { input } = setup("readonly");
    createSearchFieldController(get("[data-cf-search-field]")).clear();
    expect(input.value).toBe("tax");
  });

  it("starts with initDesignSystem", () => {
    const { input, clear } = setup();
    const system = initDesignSystem(document);
    clear.click();
    expect(input.value).toBe("");
    system.destroy();
  });
});
