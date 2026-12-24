<script lang="ts">
  import type { HTMLTextareaAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";
  import CharacterCounter from "./CharacterCounter.svelte";

  interface Props extends Omit<HTMLTextareaAttributes, "children" | "value" | "defaultValue">, DensityProps {
    value?: string;
    defaultValue?: string;
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    /** Grows with the text. `rows` is then the smallest height. */
    autosize?: boolean;
    /** Largest height with `autosize`, in rows. The text scrolls after it. */
    maxRows?: number;
    /** Shows the number of characters next to `maxlength`. */
    showCount?: boolean;
    /** Text for screen readers before the number of characters that are left. */
    countLabel?: string;
  }

  const generatedId = $props.id();

  let {
    defaultValue,
    value = $bindable(defaultValue ?? ""),
    label,
    description,
    error: ownError,
    size = "md",
    density,
    rows,
    autosize = false,
    maxRows,
    showCount = false,
    countLabel,
    class: className,
    id,
    required = false,
    "aria-describedby": consumerDescribedBy,
    ...rest
  }: Props = $props();

  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));

  const textareaId = $derived(id ?? `cf-textarea-${generatedId}`);
  const descriptionId = $derived(`${textareaId}-description`);
  const errorId = $derived(`${textareaId}-error`);
  const describedBy = $derived(
    [consumerDescribedBy, error ? errorId : description ? descriptionId : undefined]
      .filter(Boolean)
      .join(" ") || undefined,
  );
</script>

<div class="cf-field" data-density={density} data-invalid={Boolean(error) || undefined}>
  {#if label}<label class="cf-field__label" for={textareaId}
      >{label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}</label
    >{/if}
  <textarea
    bind:value
    {defaultValue}
    id={textareaId}
    class={cx("cf-textarea", className)}
    data-size={size}
    data-autosize={autosize || undefined}
    {rows}
    {required}
    aria-invalid={error ? "true" : undefined}
    aria-describedby={describedBy}
    {...rest}
    style:--cf-textarea-rows={autosize ? rows : undefined}
    style:--cf-textarea-max-rows={autosize ? maxRows : undefined}></textarea>
  {#if showCount && typeof rest.maxlength === "number"}
    <CharacterCounter count={value?.length ?? 0} maxlength={rest.maxlength} label={countLabel} />
  {/if}
  {#if error}<span id={errorId} class="cf-field__error" role="alert">{error}</span>{:else if description}<span
      id={descriptionId}
      class="cf-field__description">{description}</span
    >{/if}
</div>
