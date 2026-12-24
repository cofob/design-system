<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import {
    addPastedTags,
    addTags,
    addTypedTags,
    tagsInputLabels,
    type TagEntry,
    type TagsInputLabels,
  } from "@cofob/design-system-css";
  import ChipsControl from "../ChipsControl.svelte";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset, uniqueKeys } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLInputAttributes, "type" | "size" | "value" | "max">, DensityProps {
    label?: string;
    hint?: string;
    error?: string;
    value?: readonly string[];
    defaultValue?: readonly string[];
    onValueChange?: (value: string[]) => void;
    max?: number;
    /** Returns an error text for a value that is not valid. */
    validate?: (value: string) => string | undefined;
    labels?: Partial<TagsInputLabels>;
    containerClass?: string;
  }

  const generatedId = $props.id();

  let {
    label,
    hint,
    error,
    defaultValue = [],
    value = $bindable(defaultValue),
    onValueChange,
    max,
    validate,
    labels,
    containerClass,
    density,
    class: className,
    id,
    name,
    required = false,
    disabled = false,
    readonly = false,
    oninput,
    oncompositionend,
    onpaste,
    onkeydown,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  let text = $state("");
  let problem = $state("");
  let announcement = $state("");
  let input: HTMLInputElement;
  const initialValue = untrack(() => value);

  const inputId = $derived(id ?? `cf-tags-input-${generatedId}`);
  const labelId = $derived(label ? `${inputId}-label` : undefined);
  const hintId = $derived(hint ? `${inputId}-hint` : undefined);
  const formError = getFormError();
  const shownError = $derived(problem || error || formError(name));
  const errorId = $derived(shownError ? `${inputId}-error` : undefined);
  const texts = $derived({ ...tagsInputLabels, ...labels });
  const keys = $derived(uniqueKeys(value));
  const addOptions = $derived({ max, validate, labels: texts });

  $effect(() => input.setCustomValidity(problem));

  function change(next: readonly string[]) {
    if (next.length === value.length && next.every((entry, index) => entry === value[index])) return;
    value = [...next];
    onValueChange?.([...next]);
  }

  function remove(entry: string) {
    announcement = texts.removed(entry);
    problem = "";
    change(value.filter((candidate) => candidate !== entry));
  }

  function accept(entry: TagEntry) {
    text = entry.text;
    // A text that stays the same for Svelte still differs from the text in the input.
    input.value = text;
    problem = entry.result.error;
    announcement = entry.result.announcement;
    change(entry.result.values);
  }

  function commit() {
    const result = addTags(value, text, addOptions);
    accept({ text: result.rest, result });
  }

  function type(next: string, composing: boolean) {
    const entry = composing ? null : addTypedTags(value, next, addOptions);
    if (entry) accept(entry);
    else {
      text = next;
      problem = "";
    }
  }

  function handlePaste(event: ClipboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onpaste?.(event);
    if (event.defaultPrevented || readonly) return;
    const pasted = event.clipboardData?.getData("text") ?? "";
    const entry = addPastedTags(value, event.currentTarget, pasted, addOptions);
    if (!entry) return;
    event.preventDefault();
    accept(entry);
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onkeydown?.(event);
    if (event.defaultPrevented || readonly) return;
    // Enter belongs to the IME while it composes text.
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter" && text.trim()) {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && text === "" && !event.repeat) {
      const last = value.at(-1);
      if (last !== undefined) remove(last);
    }
  }

  $effect(() =>
    onFormReset(
      () => input.form,
      () => {
        text = "";
        problem = "";
        announcement = "";
        change(initialValue);
      },
    ),
  );
</script>

<div
  class={cx("cf-field", "cf-tags-input", containerClass)}
  data-density={density}
  data-invalid={Boolean(shownError) || undefined}
  onfocusout={(event) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    // Another window has the focus now, and the user can come back to the text.
    if (input.matches(":focus")) return;
    if (text.trim()) commit();
  }}
>
  {#if label}
    <label class="cf-field__label" id={labelId} for={inputId}
      >{label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}</label
    >
  {/if}
  <ChipsControl
    class="cf-chips"
    items={value.map((entry) => ({ value: entry, label: entry }))}
    {labelId}
    removeLabel={texts.remove}
    disabled={Boolean(disabled || readonly)}
    onRemove={remove}
    focusInput={() => input.focus()}
  >
    <!-- The input holds only new text, so the chips satisfy `required`. -->
    <input
      autocomplete="off"
      aria-invalid={shownError ? "true" : undefined}
      {...rest}
      bind:this={input}
      id={inputId}
      class={cx("cf-chips__input", className)}
      type="text"
      required={required && value.length === 0}
      aria-required={required || undefined}
      {disabled}
      {readonly}
      value={text}
      data-cf-field-name={name}
      aria-describedby={[ariaDescribedby, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
      oninput={(event) => {
        oninput?.(event);
        if (!event.defaultPrevented)
          type(event.currentTarget.value, (event as unknown as InputEvent).isComposing);
      }}
      oncompositionend={(event) => {
        oncompositionend?.(event);
        type(event.currentTarget.value, false);
      }}
      onpaste={handlePaste}
      onkeydown={handleKeydown}
    />
  </ChipsControl>
  {#if name}{#each value as entry, index (keys[index])}<input
        type="hidden"
        {name}
        value={entry}
        {disabled}
      />{/each}{/if}
  {#if shownError}
    <div class="cf-field__error" id={errorId} role="alert">{shownError}</div>
  {:else if hint}
    <div class="cf-field__hint" id={hintId}>{hint}</div>
  {/if}
  <span class="cf-visually-hidden" aria-live="polite">{announcement}</span>
</div>
