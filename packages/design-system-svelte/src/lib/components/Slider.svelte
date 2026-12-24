<script lang="ts">
  import { untrack } from "svelte";
  import { createValueCommit, createValueCommitController } from "@cofob/design-system-css";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLInputAttributes, "type" | "value" | "size">, DensityProps {
    label: string;
    value?: number;
    defaultValue?: number;
    showValue?: boolean;
    /** Shows the label, the track, and the value in one line. */
    layout?: "stacked" | "inline";
    hint?: string;
    formatValue?: (value: number) => string;
    onValueChange?: (value: number) => void;
    /** Receives the number once at the end of a change: a drag or a key press. It follows `onValueChange`. */
    onValueCommit?: (value: number) => void;
    containerClass?: string;
  }

  let {
    label,
    defaultValue = 0,
    value = $bindable(defaultValue),
    min = 0,
    max = 100,
    step = 1,
    showValue = true,
    layout = "stacked",
    hint,
    formatValue,
    onValueChange,
    onValueCommit,
    containerClass,
    density,
    class: className,
    id,
    name,
    onchange,
    oninput,
    "aria-describedby": consumerDescribedBy,
    ...rest
  }: Props = $props();

  const generatedId = $props.id();
  const inputId = $derived(id ?? `cf-slider-${generatedId}`);
  const formError = getFormError();
  const error = $derived(formError(name));
  const errorId = $derived(`${inputId}-error`);
  const hintId = $derived(hint && !error ? `${inputId}-hint` : undefined);
  // Matches how a native range input clamps an out-of-range value.
  const currentValue = $derived(Math.max(Number(min), Math.min(value, Number(max))));
  const formattedValue = $derived(formatValue ? formatValue(currentValue) : String(currentValue));
  const initialValue = untrack(() => value);
  let input: HTMLInputElement;
  let resetCount = $state(0);
  const commits = createValueCommit<number>((next) => onValueCommit?.(next));

  function setValue(next: number) {
    commits.change(value, next);
    value = next;
    onValueChange?.(next);
  }

  $effect(() => {
    const controller = createValueCommitController(input, () => commits.commit());
    return () => controller.destroy();
  });

  $effect(() =>
    onFormReset(
      () => input.form,
      () => {
        if (value !== initialValue) setValue(initialValue);
        commits.commit();
        input.value = String(value);
        // A native reset replaces the content of <output>, detaching the text node Svelte updates.
        resetCount += 1;
      },
    ),
  );
</script>

<div class={cx("cf-slider", containerClass)} data-density={density} data-layout={layout}>
  <div class="cf-slider__header">
    <label class="cf-slider__label" for={inputId}>{label}</label>
    {#if showValue}{#key resetCount}<output class="cf-slider__value" for={inputId}>{formattedValue}</output
        >{/key}{/if}
  </div>
  <input
    aria-valuetext={formatValue ? formattedValue : undefined}
    {...rest}
    bind:this={input}
    id={inputId}
    {name}
    class={cx("cf-slider__control", className)}
    type="range"
    {min}
    {max}
    {step}
    {value}
    aria-invalid={error ? "true" : rest["aria-invalid"]}
    aria-describedby={[consumerDescribedBy, error ? errorId : hintId].filter(Boolean).join(" ") || undefined}
    oninput={(event) => {
      oninput?.(event);
      if (event.defaultPrevented) return;
      setValue(event.currentTarget.valueAsNumber);
    }}
    {onchange}
  />
  {#if error}<div class="cf-field__error" id={errorId} role="alert">{error}</div>{:else if hint}<div
      class="cf-slider__hint"
      id={hintId}
    >
      {hint}
    </div>{/if}
</div>
