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
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    children?: Snippet;
    onCheckedChange?: (checked: boolean) => void;
  }

  let {
    defaultChecked = false,
    checked = $bindable(defaultChecked),
    label,
    description,
    error: ownError,
    size = "md",
    density,
    children,
    onCheckedChange,
    class: className,
    disabled = false,
    onchange,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const generatedId = $props.id();
  const labelId = `${generatedId}-label`;
  const descriptionId = `${generatedId}-description`;
  const errorId = `${generatedId}-error`;
  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));

  function handleChange(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    checked = event.currentTarget.checked;
    onchange?.(event);
    onCheckedChange?.(checked);
  }
</script>

<label
  class={cx("cf-switch", className)}
  data-density={density}
  data-size={size}
  data-state={checked ? "checked" : "unchecked"}
  data-disabled={disabled || undefined}
>
  <input
    bind:checked
    {defaultChecked}
    class="cf-switch__control"
    type="checkbox"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledby ?? (label || children ? labelId : undefined)}
    aria-invalid={error ? "true" : undefined}
    aria-describedby={[ariaDescribedby, description ? descriptionId : undefined, error ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined}
    {disabled}
    onchange={handleChange}
    {...rest}
  />
  <span class="cf-switch__track" aria-hidden="true"><span class="cf-switch__thumb"></span></span>
  {#if label || children || description}
    <span class="cf-switch__content">
      <span class="cf-switch__label" id={labelId}
        >{#if children}{@render children()}{:else}{label}{/if}</span
      >
      {#if description}<span class="cf-switch__description" id={descriptionId}>{description}</span>{/if}
    </span>
  {/if}
</label>
{#if error}<div class="cf-field__error" id={errorId} role="alert">{error}</div>{/if}
