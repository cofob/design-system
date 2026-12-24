<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";
  import CharacterCounter from "./CharacterCounter.svelte";

  interface Props
    extends Omit<HTMLInputAttributes, "children" | "size" | "value" | "defaultValue">, DensityProps {
    value?: string;
    defaultValue?: string | undefined;
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    leading?: Snippet;
    trailing?: Snippet;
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
    leading,
    trailing,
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

  const inputId = $derived(id ?? `cf-text-field-${generatedId}`);
  const descriptionId = $derived(`${inputId}-description`);
  const errorId = $derived(`${inputId}-error`);
  const describedBy = $derived(
    [consumerDescribedBy, error ? errorId : description ? descriptionId : undefined]
      .filter(Boolean)
      .join(" ") || undefined,
  );
</script>

<div class="cf-field" data-density={density} data-invalid={Boolean(error) || undefined}>
  {#if label}<label class="cf-field__label" for={inputId}
      >{label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}</label
    >{/if}
  <span class={cx("cf-input", className)} data-size={size}>
    {#if leading}<span class="cf-input__leading">{@render leading()}</span>{/if}
    <input
      bind:value
      {defaultValue}
      id={inputId}
      {required}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={describedBy}
      {...rest}
    />
    {#if trailing}<span class="cf-input__trailing">{@render trailing()}</span>{/if}
  </span>
  {#if showCount && typeof rest.maxlength === "number"}
    <CharacterCounter count={value?.length ?? 0} maxlength={rest.maxlength} label={countLabel} />
  {/if}
  {#if error}<span id={errorId} class="cf-field__error" role="alert">{error}</span>{:else if description}<span
      id={descriptionId}
      class="cf-field__description">{description}</span
    >{/if}
</div>
