<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import {
    calculateNumber,
    createNumberScrubController,
    createValueCommit,
    createValueCommitController,
    moveNumber,
    numberKeySteps,
    numberValueText,
    settleNumber,
  } from "@cofob/design-system-css";
  import { getFormError } from "../form-context.js";
  import { cx, keepServerState, onFormReset } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";

  interface Props
    extends Omit<HTMLInputAttributes, "type" | "size" | "value" | "min" | "max" | "step">, DensityProps {
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    /** Null is an empty field. */
    value?: number | null;
    defaultValue?: number | null;
    min?: number;
    max?: number;
    step?: number | "any";
    /** Receives in-range numbers while typing, the clamped number on blur or Enter, and null when cleared. */
    onValueChange?: (value: number | null) => void;
    /** Receives the number once at the end of a change: a drag, a key press, or typing. It follows `onValueChange`. */
    onValueCommit?: (value: number | null) => void;
    /** Short decoration before the number, such as X or an icon. The label must say the same. */
    leading?: Snippet;
    /** Unit after the number, such as ° or mm. Screen readers read it with the number. */
    unit?: string;
    /** Changes the number when the person drags the label or the leading content. */
    scrub?: boolean;
    /** Accepts calculations such as `1.5/2`. The input is then a text input with the role of a number field. */
    calculate?: boolean;
    /** Largest number of decimals that the field shows and reports. */
    maximumFractionDigits?: number;
    /** Shows that the field stands for several different values. Steps start from `value`. */
    mixed?: boolean;
    mixedLabel?: string;
    showStepButtons?: boolean;
    decrementLabel?: string;
    incrementLabel?: string;
    containerClass?: string;
  }

  const generatedId = $props.id();

  let {
    label,
    description,
    error: ownError,
    size = "md",
    density,
    defaultValue = null,
    value = $bindable(defaultValue),
    min,
    max,
    step = 1,
    onValueChange,
    onValueCommit,
    leading,
    unit,
    scrub = false,
    calculate = false,
    maximumFractionDigits,
    mixed = false,
    mixedLabel = "Different values",
    showStepButtons = true,
    decrementLabel = "Decrease",
    incrementLabel = "Increase",
    containerClass,
    class: className,
    id,
    required = false,
    disabled = false,
    readonly = false,
    placeholder,
    oninput,
    onblur,
    onkeydown,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));

  // Text that is being edited. It may be out of range until it is committed.
  let draft = $state<string | null>(null);
  let announcement = $state("");
  // The number that the person gives ends the mixed state, until the parent sets it again.
  let resolved = $state(false);
  let given: number | null = null;
  let root: HTMLElement;
  let input: HTMLInputElement;
  let writing = false;
  const initialValue = untrack(() => value);

  const inputId = $derived(id ?? `cf-number-field-${generatedId}`);
  const labelId = $derived(label ? `${inputId}-label` : undefined);
  const descriptionId = $derived(`${inputId}-description`);
  const errorId = $derived(`${inputId}-error`);
  const isMixed = $derived(mixed && !resolved);
  const shown = $derived(isMixed ? null : value);
  const limits = $derived({
    min,
    max,
    step,
    base: calculate ? undefined : initialValue,
    free: calculate || undefined,
    maximumFractionDigits,
  });
  const current = $derived(draft === null || calculate ? shown : parse(draft));
  const locked = $derived(Boolean(disabled || readonly));
  const atMin = $derived(current !== null && min !== undefined && current <= min);
  const atMax = $derived(current !== null && max !== undefined && moveNumber(current, 1, limits) <= current);

  function parse(text: string): number | null {
    return text === "" || !Number.isFinite(Number(text)) ? null : Number(text);
  }

  function format(number: number | null): string {
    if (number === null) return "";
    return String(
      maximumFractionDigits === undefined ? number : settleNumber(number, { maximumFractionDigits }),
    );
  }

  const commits = createValueCommit<number | null>((next) => onValueCommit?.(next));

  function report(next: number | null) {
    if (next === shown) return;
    commits.change(isMixed ? undefined : value, next);
    resolved = true;
    given = next;
    value = next;
    onValueChange?.(next);
  }

  function write(next: number | null, finished = true) {
    input.value = format(next);
    writing = true;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    draft = null;
    report(next);
    if (finished) input.dispatchEvent(new Event("change", { bubbles: true }));
    writing = false;
  }

  /** Finishes the typed text. Text that is not a number returns to the last number. */
  function settle() {
    if (input.validity.badInput) {
      // Text such as "1e" has no value and Svelte cannot see it, so replace it with the last number.
      input.value = format(shown);
    } else if (draft !== null) {
      const parsed = calculate ? calculateNumber(input.value) : parse(input.value);
      if (parsed !== null || !calculate || input.value.trim() === "") {
        const next = parsed === null ? null : settleNumber(parsed, limits);
        if (next !== (calculate ? shown : parsed)) write(next);
      }
    }
    draft = null;
  }

  function move(steps: number): boolean {
    if (locked) return false;
    if (calculate) settle();
    const from = calculate ? shown : parse(input.value);
    const next = moveNumber(from ?? (isMixed ? value : null), steps, limits);
    if (next === from) return false;
    write(next);
    return true;
  }

  function stepBy(direction: 1 | -1) {
    if (move(direction)) announcement = format(shown);
  }

  type Handled = { currentTarget: EventTarget & HTMLInputElement };

  function handleInput(event: Event & Handled) {
    oninput?.(event as Parameters<NonNullable<typeof oninput>>[0]);
    if (event.defaultPrevented || writing) return;
    readDraft();
  }

  function readDraft() {
    draft = input.value;
    if (calculate || input.validity.badInput) return;
    const parsed = parse(draft);
    if (parsed === null || settleNumber(parsed, limits) === parsed) report(parsed);
  }

  // The person can type before Svelte runs.
  keepServerState(
    untrack(() => inputId),
    () => input,
    (element) =>
      element.value === element.defaultValue || element.validity.badInput ? undefined : element.value,
    (typed) => {
      if (typed === undefined) return;
      input.value = typed;
      readDraft();
      if (input.matches(":focus")) return;
      settle();
      commits.commit();
    },
  );

  function handleKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === "Enter") {
      const text = draft;
      settle();
      if (calculate && text !== null && text !== format(shown)) announcement = format(shown);
      commits.commit();
    } else if (event.key === "Escape" && calculate && draft !== null) {
      // The same key must not also close a dialog around the field.
      event.preventDefault();
      draft = null;
    } else {
      const steps = numberKeySteps(event);
      if (steps === 0 || !(calculate || (scrub && Math.abs(steps) !== 1))) return;
      event.preventDefault();
      move(steps);
    }
  }

  $effect(() => {
    if (!mixed || value !== given) resolved = false;
  });

  $effect(() => {
    const controller = createValueCommitController(input, () => {
      if (!writing) settle();
      commits.commit();
    });
    return () => controller.destroy();
  });

  $effect(() => {
    if (!scrub) return;
    const controller = createNumberScrubController(root, {
      start() {
        settle();
        commits.commit();
        return { value: shown ?? (isMixed ? value : null), restore: !isMixed };
      },
      limits: () => limits,
      write: (next) => write(next, false),
      end(changed) {
        if (changed) input.dispatchEvent(new Event("change", { bubbles: true }));
        else commits.commit();
      },
    });
    return () => controller.destroy();
  });

  $effect(() =>
    onFormReset(
      () => input.form,
      () => {
        if (mixed) {
          input.value = "";
          draft = null;
          value = initialValue;
          resolved = false;
        } else write(initialValue);
        commits.commit();
      },
    ),
  );
</script>

<div
  bind:this={root}
  class={cx("cf-field", "cf-number-field", containerClass)}
  data-density={density}
  data-size={size}
  data-scrub={scrub || undefined}
  data-mixed={isMixed || undefined}
  data-invalid={Boolean(error) || undefined}
>
  {#if label}
    <label class="cf-field__label" id={labelId} for={inputId}
      >{label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}</label
    >
  {/if}
  <div class="cf-number-field__control">
    <!-- Arrow keys in the input do the same, so the buttons stay out of the tab order. -->
    {#if showStepButtons}<button
        type="button"
        class="cf-number-field__step"
        id={`${inputId}-decrement`}
        tabindex="-1"
        aria-label={decrementLabel}
        aria-labelledby={labelId ? `${inputId}-decrement ${labelId}` : undefined}
        aria-controls={inputId}
        aria-disabled={locked || atMin || undefined}
        data-cf-number-decrement
        onclick={() => stepBy(-1)}
      ></button>{/if}
    {#if leading}<span class="cf-number-field__leading" aria-hidden="true">{@render leading()}</span>{/if}
    <!-- The keyboard for decimals has no signs for a calculation. -->
    <input
      {...calculate
        ? {
            inputmode: "text",
            autocomplete: "off",
            spellcheck: false,
            role: "spinbutton",
            "aria-valuemin": min,
            "aria-valuemax": max,
            "aria-valuenow": shown === null ? undefined : Number(format(shown)),
          }
        : { inputmode: "decimal" }}
      aria-valuetext={isMixed && draft === null
        ? mixedLabel
        : unit && current !== null
          ? numberValueText(format(current), unit)
          : undefined}
      aria-invalid={error ? "true" : undefined}
      {...rest}
      bind:this={input}
      id={inputId}
      class={cx("cf-number-field__input", className)}
      type={calculate ? "text" : "number"}
      {...calculate ? {} : { min, max, step }}
      placeholder={isMixed ? "—" : placeholder}
      {required}
      {disabled}
      {readonly}
      value={draft ?? format(shown)}
      aria-describedby={[ariaDescribedby, error ? errorId : description ? descriptionId : undefined]
        .filter(Boolean)
        .join(" ") || undefined}
      oninput={handleInput}
      onblur={(event) => {
        onblur?.(event);
        settle();
        commits.commit();
      }}
      onkeydown={(event) => {
        onkeydown?.(event);
        handleKeydown(event);
      }}
    />
    {#if unit}<span class="cf-number-field__unit" aria-hidden="true">{unit}</span>{/if}
    {#if showStepButtons}<button
        type="button"
        class="cf-number-field__step"
        id={`${inputId}-increment`}
        tabindex="-1"
        aria-label={incrementLabel}
        aria-labelledby={labelId ? `${inputId}-increment ${labelId}` : undefined}
        aria-controls={inputId}
        aria-disabled={locked || atMax || undefined}
        data-cf-number-increment
        onclick={() => stepBy(1)}
      ></button>{/if}
  </div>
  {#if error}<span id={errorId} class="cf-field__error" role="alert">{error}</span>{:else if description}<span
      id={descriptionId}
      class="cf-field__description">{description}</span
    >{/if}
  <span class="cf-visually-hidden" aria-live="polite" data-cf-number-status>{announcement}</span>
</div>
