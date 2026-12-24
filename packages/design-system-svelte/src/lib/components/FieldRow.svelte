<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    /** Label of the group. Each control also needs its own name. */
    label: string;
    hint?: string;
    error?: string;
    /** Button after the controls. */
    action?: Snippet;
    children?: Snippet;
  }

  const id = $props.id();

  let {
    label,
    hint,
    error,
    action,
    density,
    class: className,
    children,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const labelId = `cf-field-row-${id}-label`;
  const messageId = `cf-field-row-${id}-message`;
</script>

<div
  class={cx("cf-field", "cf-field-row", className)}
  role="group"
  aria-labelledby={labelId}
  aria-describedby={[ariaDescribedby, error || hint ? messageId : undefined].filter(Boolean).join(" ") ||
    undefined}
  data-density={density}
  data-invalid={Boolean(error) || undefined}
  {...rest}
>
  <span class="cf-field__label" id={labelId}>{label}</span>
  <div class="cf-field-row__controls">
    {@render children?.()}
    {#if action}<div class="cf-field-row__action">{@render action()}</div>{/if}
  </div>
  {#if error}
    <div class="cf-field__error" id={messageId} role="alert">{error}</div>
  {:else if hint}
    <div class="cf-field__hint" id={messageId}>{hint}</div>
  {/if}
</div>
