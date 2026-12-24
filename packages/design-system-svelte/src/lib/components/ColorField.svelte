<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import {
    createValueCommit,
    createValueCommitController,
    normalizeHexColor,
  } from "@cofob/design-system-css";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";

  interface Props
    extends Omit<HTMLInputAttributes, "type" | "size" | "value" | "defaultValue">, DensityProps {
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    /** `#rrggbb`. An empty string is an empty field. */
    value?: string;
    defaultValue?: string;
    /** Receives `#rrggbb` for each change in the color picker and for finished text, and "" when cleared. */
    onValueChange?: (value: string) => void;
    /** Receives the color once at the end of a change. It follows `onValueChange`. */
    onValueCommit?: (value: string) => void;
    /** Name of the color picker. The field label comes before it. */
    pickerLabel?: string;
    containerClass?: string;
  }

  const generatedId = $props.id();

  let {
    label,
    description,
    error: ownError,
    size = "md",
    density,
    defaultValue = "",
    value = $bindable(defaultValue),
    onValueChange,
    onValueCommit,
    pickerLabel = "Color picker",
    containerClass,
    class: className,
    id,
    required = false,
    disabled = false,
    readonly = false,
    oninput,
    onblur,
    onkeydown,
    "aria-label": ariaLabel,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));
  const color = $derived(normalizeHexColor(value) ?? "");

  // Text that is being edited. It is not reported until it is committed.
  let draft = $state<string | null>(null);
  let input: HTMLInputElement;
  let picker: HTMLInputElement;
  let writing = false;
  const initialValue = untrack(() => color);

  const inputId = $derived(id ?? `cf-color-field-${generatedId}`);
  const pickerId = $derived(`${inputId}-picker`);
  const labelId = $derived(label ? `${inputId}-label` : undefined);
  const descriptionId = $derived(`${inputId}-description`);
  const errorId = $derived(`${inputId}-error`);

  const commits = createValueCommit<string>((next) => onValueCommit?.(next));

  function report(next: string) {
    if (next === color) return;
    commits.change(color, next);
    value = next;
    onValueChange?.(next);
  }

  function dispatch(type: "input" | "change") {
    writing = true;
    input.dispatchEvent(new Event(type, { bubbles: true }));
    writing = false;
  }

  function write(next: string, finished: boolean) {
    input.value = next;
    dispatch("input");
    if (finished) dispatch("change");
    draft = null;
    report(next);
  }

  function settle() {
    if (draft !== null) {
      // Text that is not a color returns to the last one.
      const next = draft.trim() === "" ? "" : (normalizeHexColor(draft) ?? color);
      if (next !== draft) write(next, true);
      else report(next);
      draft = null;
    }
    commits.commit();
  }

  $effect(() => {
    const controller = createValueCommitController(picker, () => {
      dispatch("change");
      commits.commit();
    });
    return () => controller.destroy();
  });

  $effect(() =>
    onFormReset(
      () => input.form,
      () => {
        write(initialValue, true);
        picker.value = initialValue || "#000000";
        commits.commit();
      },
    ),
  );
</script>

<div
  class={cx("cf-field", "cf-color-field", containerClass)}
  data-density={density}
  data-invalid={Boolean(error) || undefined}
>
  {#if label}
    <label class="cf-field__label" id={labelId} for={inputId}
      >{label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}</label
    >
  {/if}
  <span class="cf-input cf-color-field__control" data-size={size}>
    <span class="cf-input__leading">
      <input
        bind:this={picker}
        type="color"
        class="cf-color-field__picker"
        id={pickerId}
        aria-label={ariaLabel ? `${ariaLabel} ${pickerLabel}` : pickerLabel}
        aria-labelledby={labelId ? `${labelId} ${pickerId}` : undefined}
        disabled={disabled || readonly}
        data-empty={color === "" ? "" : undefined}
        value={color || "#000000"}
        oninput={(event) => write(event.currentTarget.value, false)}
      />
    </span>
    <input
      autocomplete="off"
      spellcheck="false"
      aria-invalid={error ? "true" : undefined}
      {...rest}
      bind:this={input}
      id={inputId}
      class={cx("cf-color-field__input", className)}
      type="text"
      {required}
      {disabled}
      {readonly}
      value={draft ?? color}
      aria-label={ariaLabel}
      aria-describedby={[ariaDescribedby, error ? errorId : description ? descriptionId : undefined]
        .filter(Boolean)
        .join(" ") || undefined}
      oninput={(event) => {
        oninput?.(event);
        if (!event.defaultPrevented && !writing) draft = event.currentTarget.value;
      }}
      onblur={(event) => {
        onblur?.(event);
        settle();
      }}
      onkeydown={(event) => {
        onkeydown?.(event);
        if (event.defaultPrevented || event.isComposing) return;
        if (event.key === "Enter") settle();
        else if (event.key === "Escape" && draft !== null) {
          // The same key must not also close a dialog around the field.
          event.preventDefault();
          draft = null;
        }
      }}
    />
  </span>
  {#if error}<span id={errorId} class="cf-field__error" role="alert">{error}</span>{:else if description}<span
      id={descriptionId}
      class="cf-field__description">{description}</span
    >{/if}
</div>
