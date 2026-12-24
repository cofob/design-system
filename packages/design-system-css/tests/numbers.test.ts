import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calculateNumber,
  createColorFieldController,
  createNumberFieldController,
  createValueCommitController,
  moveNumber,
  normalizeHexColor,
  numberValueText,
} from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

function setup(input: string, root = "") {
  document.body.innerHTML = `
    <form><div class="cf-number-field" ${root}>
      <label class="cf-field__label" for="number">Size</label>
      <span class="cf-number-field__leading">X</span>
      <input class="cf-number-field__input" id="number" ${input}>
      <span class="cf-number-field__unit">mm</span>
    </div></form>`;
  const field = document.querySelector<HTMLElement>(".cf-number-field")!;
  const calls: [string, number | null][] = [];
  const controller = createNumberFieldController(field, {
    onValueChange: (value) => calls.push(["change", value]),
    onValueCommit: (value) => calls.push(["commit", value]),
  });
  return { field, input: document.querySelector("input")!, calls, controller };
}

const calculation = 'type="text" role="spinbutton" data-step="0.1"';

function pointer(target: Element, type: string, clientX: number, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, ...init });
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
  target.dispatchEvent(event);
}

function key(target: Element, name: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function type(input: HTMLInputElement, text: string) {
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("number helpers", () => {
  it.each([
    ["1.5/2", 0.75],
    ["(2+3)*4", 20],
    ["2+3*4", 14],
    ["-(1 - 3)", 2],
    ["0.1+0.2", 0.3],
    ["1,5 × 2", 3],
    ["9 ÷ 3 − 1", 2],
    ["1.", 1],
    [".5", 0.5],
    ["1e-7", 1e-7],
    ["", null],
    ["1/0", null],
    ["2 3", null],
    ["2(3)", null],
    ["(1", null],
    ["1.2.3", null],
    ["2 px", null],
    ["alert(1)", null],
    ["(".repeat(100_000), null],
  ])("calculates %j", (text, expected) => {
    expect(calculateNumber(text)).toBe(expected);
  });

  it.each([
    [1.234, 1, { step: 0.1, free: true }, 1.334],
    [1, 0.1, { step: 0.1, free: true }, 1.01],
    [1, 0.3, { step: 0.05, free: true }, 1.015],
    [1, 10, { step: 0.05, free: true }, 1.5],
    [1.23456, 1, { step: 0.1, free: true, maximumFractionDigits: 3 }, 1.335],
    [0.05, -1, { step: 0.1, free: true, min: 0 }, 0],
    // A field with fixed steps stays on them.
    [2.4, 10, { step: 1 }, 12],
    [2, 0.1, { step: 1 }, 3],
    [2, -10, { step: 1, min: 0 }, 0],
    [2, 10, { step: 2, min: 0, max: 7 }, 6],
    [2, 0.1, { step: "any" }, 2.1],
    [null, 1, { free: true }, 1],
  ] as const)("moves %s by %s steps with %o to %s", (value, steps, options, expected) => {
    expect(moveNumber(value, steps, options)).toBe(expected);
  });

  it("puts a space only before a unit with letters", () => {
    expect([numberValueText("45", "°"), numberValueText("10", "mm")]).toEqual(["45°", "10 mm"]);
  });
});

describe("number field with calculations", () => {
  it("reports the result once, and keeps the last number for wrong text", () => {
    const { input, calls } = setup(`${calculation} value="2" aria-valuemax="10"`);
    expect(input.getAttribute("aria-valuenow")).toBe("2");
    expect(input.getAttribute("aria-valuetext")).toBe("2 mm");
    type(input, "1.5/2");
    expect(calls).toEqual([]);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    expect(input.value).toBe("0.75");
    expect(input.getAttribute("aria-valuetext")).toBe("0.75 mm");
    input.dispatchEvent(new Event("blur"));
    type(input, "2+");
    input.dispatchEvent(new Event("blur"));
    expect(input.value).toBe("0.75");
    type(input, "6*6");
    input.dispatchEvent(new Event("blur"));
    expect(calls).toEqual([
      ["change", 0.75],
      ["commit", 0.75],
      ["change", 10],
      ["commit", 10],
    ]);
  });

  it("drops the text on Escape and leaves the key alone without a text", () => {
    const { input, calls } = setup(`${calculation} value="2"`);
    type(input, "7");
    expect(key(input, "Escape").defaultPrevented).toBe(true);
    expect(input.value).toBe("2");
    expect(key(input, "Escape").defaultPrevented).toBe(false);
    expect(calls).toEqual([]);
  });

  it("commits once for a held arrow key, with Shift and Alt for other steps", () => {
    const { input, calls } = setup(`${calculation} value="1"`);
    key(input, "ArrowUp");
    key(input, "ArrowUp", { repeat: true });
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowUp" }));
    key(input, "ArrowDown", { shiftKey: true });
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowDown" }));
    key(input, "ArrowUp", { altKey: true });
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowUp" }));
    expect(calls).toEqual([
      ["change", 1.1],
      ["change", 1.2],
      ["commit", 1.2],
      ["change", 0.2],
      ["commit", 0.2],
      ["change", 0.21],
      ["commit", 0.21],
    ]);
  });

  it("does not round a number that the person has not changed", () => {
    const { input, calls } = setup(`${calculation} value="1.23456"`, 'data-maximum-fraction-digits="3"');
    input.dispatchEvent(new Event("blur"));
    expect(input.value).toBe("1.23456");
    expect(calls).toEqual([]);
  });
});

describe("number field drag", () => {
  it("reports each step and commits once, without a click on the field", () => {
    const { field, input, calls } = setup('type="number" value="5"', "data-scrub");
    const changes = vi.fn();
    input.addEventListener("change", changes);
    const handle = field.querySelector(".cf-number-field__leading")!;
    pointer(handle, "pointerdown", 100);
    pointer(handle, "pointermove", 103);
    expect(calls).toEqual([]);
    pointer(handle, "pointermove", 104);
    pointer(handle, "pointermove", 112, { shiftKey: true });
    pointer(handle, "pointerup", 112);
    handle.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(calls).toEqual([
      ["change", 6],
      ["change", 26],
      ["commit", 26],
    ]);
    expect(changes).toHaveBeenCalledOnce();
    expect(document.activeElement).not.toBe(input);
  });

  it("moves the focus into the field for a press without a drag", () => {
    const { field, input } = setup('type="number" value="5"', "data-scrub");
    const handle = field.querySelector(".cf-number-field__leading")!;
    pointer(handle, "pointerdown", 100);
    pointer(handle, "pointerup", 100);
    handle.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(document.activeElement).toBe(input);
  });

  it.each(["Escape", "pointercancel"])("returns to the start on %s and does not commit", (reason) => {
    const { field, input, calls } = setup('type="number" value="5"', "data-scrub");
    const label = field.querySelector("label")!;
    pointer(label, "pointerdown", 100);
    pointer(label, "pointermove", 90);
    const outside = vi.fn();
    document.body.addEventListener("keydown", outside, { once: true });
    if (reason === "Escape") {
      expect(key(document.body, "Escape").defaultPrevented).toBe(true);
      expect(outside).not.toHaveBeenCalled();
      pointer(label, "pointermove", 40);
      pointer(label, "pointerup", 40);
    } else pointer(label, "pointercancel", 90);
    expect(input.value).toBe("5");
    expect(calls).toEqual([
      ["change", 3],
      ["change", 5],
    ]);
  });

  it("goes the other way in RTL and does nothing while the field is disabled", () => {
    const { field, input, calls } = setup(
      'type="number" value="5"',
      'data-scrub dir="rtl" style="direction: rtl"',
    );
    const label = field.querySelector("label")!;
    pointer(label, "pointerdown", 100);
    pointer(label, "pointermove", 96);
    pointer(label, "pointerup", 96);
    expect(calls).toEqual([
      ["change", 6],
      ["commit", 6],
    ]);
    input.disabled = true;
    pointer(label, "pointerdown", 100);
    pointer(label, "pointermove", 0);
    expect(input.value).toBe("6");
  });
});

describe("number field with different values", () => {
  it("is empty, starts from the given number, and returns with a form reset", () => {
    vi.useFakeTimers();
    const { field, input, calls } = setup(
      `${calculation} placeholder="—" aria-valuetext="Different values"`,
      'data-mixed="2" data-scrub',
    );
    expect(input.hasAttribute("aria-valuenow")).toBe(false);
    key(input, "ArrowUp");
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowUp" }));
    expect(calls).toEqual([
      ["change", 2.1],
      ["commit", 2.1],
    ]);
    expect(field.hasAttribute("data-mixed")).toBe(false);
    expect(input.placeholder).toBe("");
    expect(input.getAttribute("aria-valuetext")).toBe("2.1 mm");
    input.form!.reset();
    vi.runAllTimers();
    expect(input.placeholder).toBe("—");
    expect(input.getAttribute("aria-valuetext")).toBe("Different values");
  });

  it("keeps the number of a drag that Escape ends", () => {
    const { field, input, calls } = setup('type="number"', 'data-mixed="2" data-scrub');
    const label = field.querySelector("label")!;
    pointer(label, "pointerdown", 100);
    pointer(label, "pointermove", 104);
    key(input, "Escape");
    pointer(label, "pointerup", 104);
    expect(calls).toEqual([
      ["change", 3],
      ["commit", 3],
    ]);
    expect(input.value).toBe("3");
  });
});

describe("value commit controller", () => {
  it("waits for the key of a range input, and reports a pointer change at once", () => {
    document.body.innerHTML = '<input type="range">';
    const input = document.querySelector("input")!;
    const onCommit = vi.fn();
    const controller = createValueCommitController(input, onCommit);
    const change = () => input.dispatchEvent(new Event("change"));
    change();
    expect(onCommit).toHaveBeenCalledTimes(1);
    key(input, "ArrowRight");
    change();
    key(input, "ArrowRight");
    change();
    expect(onCommit).toHaveBeenCalledTimes(1);
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight" }));
    expect(onCommit).toHaveBeenCalledTimes(2);
    controller.destroy();
    change();
    expect(onCommit).toHaveBeenCalledTimes(2);
  });
});

describe("color field controller", () => {
  it("normalizes hexadecimal colors", () => {
    expect(["#ABC", "0ea5e9", " #0EA5E9 ", "#abcd", "red", ""].map(normalizeHexColor)).toEqual([
      "#aabbcc",
      "#0ea5e9",
      "#0ea5e9",
      null,
      null,
      null,
    ]);
  });

  it("keeps the picker and the text equal, and reports finished text only", () => {
    vi.useFakeTimers();
    document.body.innerHTML = `<form><div><input type="color" value="#0ea5e9"><input name="color" value="#0ea5e9"></div></form>`;
    const [picker, text] = document.querySelectorAll("input");
    const calls: [string, string][] = [];
    const controller = createColorFieldController(document.querySelector("div")!, {
      onValueChange: (value) => calls.push(["change", value]),
      onValueCommit: (value) => calls.push(["commit", value]),
    });
    type(picker!, "#111111");
    type(picker!, "#222222");
    expect(text!.value).toBe("#222222");
    picker!.dispatchEvent(new Event("change", { bubbles: true }));
    type(text!, "#abc");
    expect(controller.getValue()).toBe("#222222");
    text!.dispatchEvent(new Event("change", { bubbles: true }));
    expect(picker!.value).toBe("#aabbcc");
    type(text!, "red");
    text!.dispatchEvent(new Event("blur"));
    expect(text!.value).toBe("#aabbcc");
    type(text!, "");
    text!.dispatchEvent(new Event("blur"));
    expect(picker!.hasAttribute("data-empty")).toBe(true);
    text!.form!.reset();
    vi.runAllTimers();
    expect(picker!.value).toBe("#0ea5e9");
    expect(calls).toEqual([
      ["change", "#111111"],
      ["change", "#222222"],
      ["commit", "#222222"],
      ["change", "#aabbcc"],
      ["commit", "#aabbcc"],
      ["change", ""],
      ["commit", ""],
      ["change", "#0ea5e9"],
      ["commit", "#0ea5e9"],
    ]);
  });
});
