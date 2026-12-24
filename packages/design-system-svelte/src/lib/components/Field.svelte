<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    label?: string;
    forId?: string;
    description?: string;
    error?: string;
    required?: boolean;
    children?: Snippet;
  }

  let {
    label,
    forId,
    description,
    error,
    required = false,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const descriptionId = $derived(forId ? `${forId}-description` : undefined);
  const errorId = $derived(forId ? `${forId}-error` : undefined);
</script>

<div
  class={cx("cf-field", className)}
  data-density={density}
  data-invalid={Boolean(error) || undefined}
  {...rest}
>
  {#if label}
    <label class="cf-field__label" for={forId}>
      {label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}
    </label>
  {/if}
  {@render children?.()}
  {#if error}<p class="cf-field__error" id={errorId} role="alert">{error}</p>{:else if description}<p
      class="cf-field__description"
      id={descriptionId}
    >
      {description}
    </p>{/if}
</div>
