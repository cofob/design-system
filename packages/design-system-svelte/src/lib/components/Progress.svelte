<script lang="ts">
  import type { HTMLProgressAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLProgressAttributes, "value">, DensityProps {
    value?: number;
    label?: string;
    valueLabel?: string;
    animated?: boolean;
    showValue?: boolean;
  }

  let {
    value,
    max = 100,
    label,
    valueLabel,
    animated = false,
    showValue = true,
    density,
    class: className,
    id,
    ...rest
  }: Props = $props();
  const generatedId = $props.id();
  const progressId = $derived(id ?? `cf-progress-${generatedId}`);
  const resolvedMax = $derived(Number.isFinite(Number(max)) && Number(max) > 0 ? Number(max) : 100);
  const resolvedValue = $derived(
    value === undefined || value === null
      ? undefined
      : Math.min(resolvedMax, Math.max(0, Number.isNaN(value) ? 0 : value)),
  );
  const automaticLabel = $derived(
    resolvedValue === undefined ? "In progress" : `${Math.round((resolvedValue / resolvedMax) * 100)}%`,
  );
</script>

<div
  class={cx("cf-progress", className)}
  data-density={density}
  data-state={resolvedValue === undefined ? "indeterminate" : "determinate"}
  data-animated={animated || undefined}
>
  {#if label || showValue}
    <div class="cf-progress__header">
      {#if label}<label class="cf-progress__label" for={progressId}>{label}</label>{:else}<span></span>{/if}
      {#if showValue}<span class="cf-progress__value">{valueLabel ?? automaticLabel}</span>{/if}
    </div>
  {/if}
  <progress class="cf-progress__track" id={progressId} value={resolvedValue} max={resolvedMax} {...rest}
    >{automaticLabel}</progress
  >
</div>
