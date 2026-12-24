import { afterEach, describe, expect, it, vi } from "vitest";
import { clampNumber, createNumberFieldController, initDesignSystem, stepNumber } from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

function setup(attributes = 'min="1" max="5" value="2"') {
  document.body.innerHTML = `
    <form>
      <div data-cf-number-field>
        <button type="button" data-cf-number-decrement></button>
        <input type="number" ${attributes}>
        <button type="button" data-cf-number-increment></button>
        <span data-cf-number-status></span>
      </div>
    </form>`;
  return {
    root: document.querySelector<HTMLElement>("[data-cf-number-field]")!,
    input: document.querySelector("input")!,
    decrement: document.querySelector<HTMLButtonElement>("[data-cf-number-decrement]")!,
    increment: document.querySelector<HTMLButtonElement>("[data-cf-number-increment]")!,
    status: document.querySelector("[data-cf-number-status]")!,
  };
}

function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("number helpers", () => {
  it.each([
    [0.2, 1, { step: 0.1 }, 0.3],
    [0.3, -1, { step: 0.1 }, 0.2],
    [1.005, 1, { step: 0.001 }, 1.006],
    [0, 1, { step: 1e-7 }, 1e-7],
    [-0.1, 1, { step: 0.1 }, 0],
    // Unaligned values move to the neighbouring step, counted from min.
    [2.4, 1, { step: 1 }, 3],
    [2.4, -1, { step: 1 }, 2],
    [2, 1, { min: 1, step: 3 }, 4],
    [2.5, 1, { step: "any" }, 3.5],
    // An empty field starts from zero inside the limits.
    [null, 1, { min: 5, max: 9 }, 5],
    [null, -1, {}, -1],
    // Values beyond a limit never jump against the direction.
    [12, 1, { max: 10 }, 12],
    [12, -1, { max: 10 }, 10],
  ] as const)("steps %s by %s with %o to %s", (value, direction, options, expected) => {
    expect(stepNumber(value, direction, options)).toBe(expected);
  });

  it.each([
    [0, { min: 1, max: 5 }, 1],
    [9, { min: 1, max: 5 }, 5],
    [9, { min: 0, max: 5, step: 2 }, 4],
    [9, { min: 0, max: 5, step: "any" }, 5],
    [0.95, { min: 0, max: 0.9, step: 0.3 }, 0.9],
    [3.3, { min: 1, max: 5 }, 3.3],
    [3, { min: 5, max: 1 }, 3],
  ] as const)("clamps %s with %o to %s", (value, options, expected) => {
    expect(clampNumber(value, options)).toBe(expected);
  });
});

describe("number field controller", () => {
  it("steps through native events, announces the value, and disables steps at the limits", () => {
    const { root, input, decrement, increment, status } = setup();
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    input.addEventListener("change", onChange);
    const controller = createNumberFieldController(root, { onValueChange });

    decrement.click();
    expect(input.value).toBe("1");
    expect(status.textContent).toBe("1");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(1);
    expect(onChange).toHaveBeenCalledOnce();
    expect(decrement.getAttribute("aria-disabled")).toBe("true");
    decrement.click();
    expect(onValueChange).toHaveBeenCalledOnce();

    increment.click();
    expect(controller.getValue()).toBe(2);
    expect(decrement.hasAttribute("aria-disabled")).toBe(false);
  });

  it("keeps out-of-range text while typing and clamps it before change listeners run", () => {
    const { root, input } = setup();
    const onValueChange = vi.fn();
    const seen: string[] = [];
    input.addEventListener("change", () => seen.push(input.value));
    createNumberFieldController(root, { onValueChange });

    type(input, "42");
    expect(input.value).toBe("42");
    expect(onValueChange).not.toHaveBeenCalled();
    input.dispatchEvent(new Event("change", { bubbles: true }));
    expect(input.value).toBe("5");
    expect(seen).toEqual(["5"]);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(5);

    type(input, "");
    input.dispatchEvent(new Event("blur"));
    expect(input.value).toBe("");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it("ignores steps while disabled or read-only and follows a form reset", () => {
    vi.useFakeTimers();
    const { root, input, increment } = setup();
    const onValueChange = vi.fn();
    const controller = createNumberFieldController(root, { onValueChange });
    controller.increment();
    input.form!.reset();
    vi.runAllTimers();
    expect(onValueChange.mock.calls).toEqual([[3], [2]]);

    input.readOnly = true;
    controller.increment();
    input.readOnly = false;
    input.disabled = true;
    increment.click();
    expect(input.value).toBe("2");
  });

  it("ignores a cancelled reset and stops after destroy", () => {
    vi.useFakeTimers();
    const { root, input, decrement } = setup('min="1" max="5" value="1"');
    const onValueChange = vi.fn();
    const controller = createNumberFieldController(root, { onValueChange });
    controller.increment();
    input.form!.addEventListener("reset", (event) => event.preventDefault(), { once: true });
    input.form!.reset();
    vi.runAllTimers();
    expect(input.value).toBe("2");
    expect(onValueChange.mock.calls).toEqual([[2]]);

    input.form!.reset();
    controller.destroy();
    vi.runAllTimers();
    expect(onValueChange.mock.calls).toEqual([[2]]);
    expect(decrement.hasAttribute("aria-disabled")).toBe(false);
  });

  it("restores the markup on destroy and honors the managed opt-out", () => {
    const { root, input, increment, decrement } = setup('min="1" max="5" value="1"');
    const controller = createNumberFieldController(root);
    expect(decrement.getAttribute("aria-disabled")).toBe("true");
    controller.destroy();
    expect(decrement.hasAttribute("aria-disabled")).toBe(false);
    increment.click();
    expect(input.value).toBe("1");

    const enhanced = initDesignSystem(document);
    increment.click();
    expect(input.value).toBe("2");
    enhanced.destroy();

    root.dataset.cfNumberFieldManaged = "true";
    const skipped = initDesignSystem(document);
    increment.click();
    expect(input.value).toBe("2");
    skipped.destroy();
  });
});
