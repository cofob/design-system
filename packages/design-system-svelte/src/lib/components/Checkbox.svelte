<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";

  interface Props
    extends
      Omit<HTMLInputAttributes, "children" | "type" | "checked" | "defaultChecked" | "size">,
      DensityProps {
    checked?: boolean;
    defaultChecked?: boolean;
    indeterminate?: boolean;
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    children?: Snippet;
  }

  let {
    defaultChecked = false,
    checked = $bindable(defaultChecked),
    indeterminate = $bindable(false),
    label,
    description,
    error: ownError,
    size = "md",
    density,
    children,
    class: className,
    disabled = false,
    onchange,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const errorId = $props.id();
  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));
  let input: HTMLInputElement;
  $effect(() => {
    if (input) input.indeterminate = indeterminate;
  });

  function handleChange(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    // Activating a mixed checkbox resolves it natively, so the reported state must follow.
    indeterminate = event.currentTarget.indeterminate;
    onchange?.(event);
  }
</script>

<label
  class={cx("cf-checkbox", className)}
  data-density={density}
  data-size={size}
  data-state={indeterminate ? "indeterminate" : checked ? "checked" : "unchecked"}
  data-disabled={disabled || undefined}
>
  <input
    bind:this={input}
    bind:checked
    {defaultChecked}
    type="checkbox"
    aria-checked={indeterminate ? "mixed" : checked}
    {disabled}
    onchange={handleChange}
    aria-invalid={error ? "true" : undefined}
    aria-describedby={[ariaDescribedby, error ? errorId : undefined].filter(Boolean).join(" ") || undefined}
    {...rest}
  />
  <span class="cf-checkbox__control" aria-hidden="true"></span>
  <span class="cf-checkbox__content">
    <span class="cf-checkbox__label"
      >{#if children}{@render children()}{:else}{label}{/if}</span
    >
    {#if description}<span class="cf-checkbox__description">{description}</span>{/if}
  </span>
</label>
{#if error}<div class="cf-field__error" id={errorId} role="alert">{error}</div>{/if}
