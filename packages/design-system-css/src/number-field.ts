import { addListener, createAttributeStore, createCleanup, onFormReset } from "./internal/dom.js";
import {
  calculateNumber,
  finite,
  moveNumber,
  numberKeySteps,
  numberValueText,
  settleNumber,
  type NumberMoveOptions,
} from "./number.js";
import { createNumberScrubController } from "./number-scrub.js";
import type { Controller } from "./types.js";
import { createValueCommit, createValueCommitController } from "./value-commit.js";

export interface NumberFieldControllerOptions {
  /** Receives in-range numbers while typing, the clamped number on commit, and null for an empty field. */
  onValueChange?: (value: number | null) => void;
  /** Receives the number when the person has finished a change. It follows `onValueChange`. */
  onValueCommit?: (value: number | null) => void;
}

export interface NumberFieldController extends Controller {
  increment(): void;
  decrement(): void;
  getValue(): number | null;
}

function numericAttribute(input: HTMLInputElement, name: string): number | undefined {
  const value = input.getAttribute(name);
  return value === null || value.trim() === "" ? undefined : finite(Number(value));
}

/**
 * Adds step buttons and commit-time clamping to a labelled number input. With `type="text"` and
 * `role="spinbutton"`, the input accepts calculations; its limits are `aria-valuemin` and `aria-valuemax`, and
 * its step is `data-step`.
 */
export function createNumberFieldController(
  root: HTMLElement,
  options: NumberFieldControllerOptions = {},
): NumberFieldController {
  const input = root.querySelector<HTMLInputElement>(
    "[data-cf-number-input], input[type='number'], input[role='spinbutton']",
  );
  if (!input) throw new Error("NumberField requires a number input.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const decrementButton = root.querySelector<HTMLButtonElement>("[data-cf-number-decrement]");
  const incrementButton = root.querySelector<HTMLButtonElement>("[data-cf-number-increment]");
  const status = root.querySelector<HTMLElement>("[data-cf-number-status]");
  const unit = root.querySelector(".cf-number-field__unit")?.textContent?.trim() ?? "";
  const calculates = input.type !== "number";
  const scrubs = root.hasAttribute("data-scrub");
  // The field shows several different values until the person gives one. Steps start from the number in data-mixed.
  const startsMixed = root.hasAttribute("data-mixed");
  const mixedStart = root.dataset.mixed ? (finite(Number(root.dataset.mixed)) ?? null) : null;
  const mixedText = startsMixed ? input.getAttribute("aria-valuetext") : null;
  const mixedPlaceholder = startsMixed ? input.getAttribute("placeholder") : null;
  let mixed = startsMixed;
  /** Whether the person has typed text that is not finished. */
  let typed = false;
  let writing = false;

  const step = (): number | "any" | undefined =>
    input.getAttribute("step")?.trim().toLowerCase() === "any"
      ? "any"
      : (numericAttribute(input, "step") ?? numericAttribute(input, "data-step"));
  const limits = (): NumberMoveOptions => ({
    min: numericAttribute(input, "min") ?? numericAttribute(input, "aria-valuemin"),
    max: numericAttribute(input, "max") ?? numericAttribute(input, "aria-valuemax"),
    step: step(),
    base: calculates ? undefined : numericAttribute(input, "value"),
    free: calculates || undefined,
    maximumFractionDigits: root.dataset.maximumFractionDigits
      ? finite(Number(root.dataset.maximumFractionDigits))
      : undefined,
  });
  const parse = (): number | null => {
    if (calculates) return calculateNumber(input.value);
    return input.value === "" ? null : (finite(Number(input.value)) ?? null);
  };

  let reported = parse();
  const getValue = (): number | null => (calculates && typed ? reported : parse());
  const commits = createValueCommit<number | null>((value) => options.onValueCommit?.(value));

  const sync = () => {
    const value = getValue();
    const locked = input.disabled || input.readOnly;
    const { min } = limits();
    const atMin = value !== null && min !== undefined && value <= min;
    const atMax = value !== null && limits().max !== undefined && moveNumber(value, 1, limits()) <= value;
    if (decrementButton) {
      attributes.set(decrementButton, "aria-disabled", locked || atMin ? "true" : null);
    }
    if (incrementButton) {
      attributes.set(incrementButton, "aria-disabled", locked || atMax ? "true" : null);
    }
    if (calculates) attributes.set(input, "aria-valuenow", value === null ? null : String(value));
    if (startsMixed) {
      attributes.set(root, "data-mixed", mixed ? String(mixedStart ?? "") : null);
      attributes.set(input, "placeholder", mixed ? mixedPlaceholder : null);
    }
    if (unit || startsMixed) {
      attributes.set(
        input,
        "aria-valuetext",
        value !== null && unit ? numberValueText(String(value), unit) : mixed ? mixedText : null,
      );
    }
  };
  const report = () => {
    const value = getValue();
    if (value === reported) return;
    commits.change(mixed ? undefined : reported, value);
    reported = value;
    mixed = false;
    options.onValueChange?.(value);
  };
  /** Finishes the text: text that is not a number returns to the last number. */
  const settle = () => {
    const value = parse();
    if (input.validity?.badInput || (calculates && value === null && input.value.trim() !== "")) {
      input.value = reported === null ? "" : String(reported);
    } else if (value !== null) {
      // A number from the page keeps its decimals until the person changes it.
      const settled = settleNumber(
        value,
        typed ? limits() : { ...limits(), maximumFractionDigits: undefined },
      );
      if (settled !== value || (calculates && typed)) input.value = String(settled);
    }
    typed = false;
    report();
    sync();
  };
  const write = (value: number | null, ...events: ("input" | "change")[]) => {
    input.value = value === null ? "" : String(value);
    typed = false;
    writing = true;
    for (const event of events) input.dispatchEvent(new Event(event, { bubbles: true }));
    writing = false;
  };
  const move = (steps: number) => {
    if (input.disabled || input.readOnly) return false;
    if (typed) settle();
    const value = getValue();
    const next = moveNumber(value ?? (mixed ? mixedStart : null), steps, limits());
    if (next === value) return false;
    write(next, "input", "change");
    return true;
  };
  const press = (steps: number) => {
    if (move(steps) && status) status.textContent = input.value;
  };

  cleanup.add(
    addListener(input, "input", () => {
      typed = !writing;
      if (calculates && typed) return;
      const value = getValue();
      if (!input.validity?.badInput && (value === null || settleNumber(value, limits()) === value)) report();
      sync();
    }),
  );
  // Capture on the root clamps before change listeners on the input read its value.
  cleanup.add(
    addListener(
      root,
      "change",
      (event) => {
        if (event.target === input) settle();
      },
      true,
    ),
  );
  cleanup.add(
    addListener(input, "blur", () => {
      settle();
      commits.commit();
    }),
  );
  const commitController = createValueCommitController(input, () => commits.commit());
  cleanup.add(() => commitController.destroy());
  cleanup.add(
    addListener(input, "keydown", (event) => {
      const key = event as KeyboardEvent;
      if (key.defaultPrevented || key.isComposing) return;
      if (key.key === "Escape" && calculates && typed) {
        // The same key must not also close a dialog around the field.
        key.preventDefault();
        input.value = reported === null ? "" : String(reported);
        typed = false;
        return;
      }
      const steps = numberKeySteps(key);
      if (steps === 0 || !(calculates || (scrubs && Math.abs(steps) !== 1))) return;
      key.preventDefault();
      move(steps);
    }),
  );
  if (decrementButton) cleanup.add(addListener(decrementButton, "click", () => press(-1)));
  if (incrementButton) cleanup.add(addListener(incrementButton, "click", () => press(1)));
  if (scrubs) {
    const scrub = createNumberScrubController(root, {
      start() {
        settle();
        commits.commit();
        return { value: getValue() ?? (mixed ? mixedStart : null), restore: !mixed };
      },
      limits,
      write: (value) => write(value, "input"),
      end(changed) {
        if (changed) input.dispatchEvent(new Event("change", { bubbles: true }));
        else commits.commit();
      },
    });
    cleanup.add(() => scrub.destroy());
  }
  cleanup.add(
    onFormReset(input, () => {
      typed = false;
      if (startsMixed && getValue() === null) {
        mixed = true;
        reported = null;
      } else report();
      sync();
      commits.commit();
    }),
  );
  sync();

  return {
    increment: () => press(1),
    decrement: () => press(-1),
    getValue,
    destroy() {
      cleanup.destroy();
      attributes.restore();
      if (status) status.textContent = "";
    },
  };
}
