<script lang="ts">
  import type { HTMLMeterAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props
    extends Omit<HTMLMeterAttributes, "value" | "min" | "max" | "low" | "high" | "optimum">, DensityProps {
    value: number;
    min?: number;
    max?: number;
    low?: number;
    high?: number;
    optimum?: number;
    label?: string;
    valueLabel?: string;
    showValue?: boolean;
    /** Shows marks at `low` and `high`. */
    showThresholds?: boolean;
  }

  let {
    value,
    min = 0,
    max = 100,
    low,
    high,
    optimum,
    label,
    valueLabel,
    showValue = true,
    showThresholds = true,
    density,
    class: className,
    id,
    ...rest
  }: Props = $props();
  const generatedId = $props.id();
  const meterId = $derived(id ?? `cf-meter-${generatedId}`);
  const percent = (entry: number) =>
    max > min ? (Math.min(max, Math.max(min, entry || 0)) - min) / (max - min) : 0;
  const automaticLabel = $derived(`${Math.round(percent(value) * 100)}%`);
  const thresholds = $derived(
    showThresholds
      ? [low, high].filter((entry): entry is number => entry !== undefined && entry > min && entry < max)
      : [],
  );
</script>

<div class={cx("cf-meter", className)} data-density={density}>
  {#if label || showValue}
    <div class="cf-meter__header">
      {#if label}<label class="cf-meter__label" for={meterId}>{label}</label>{:else}<span></span>{/if}
      {#if showValue}<span class="cf-meter__value">{valueLabel ?? automaticLabel}</span>{/if}
    </div>
  {/if}
  <div class="cf-meter__track">
    <meter
      class="cf-meter__control"
      id={meterId}
      {min}
      {max}
      {low}
      {high}
      {optimum}
      value={Number.isFinite(value) ? value : min}
      aria-valuetext={valueLabel ?? automaticLabel}
      {...rest}>{automaticLabel}</meter
    >
    {#each thresholds as entry, index (index)}
      <span class="cf-meter__threshold" style:inset-inline-start={`${percent(entry) * 100}%`}></span>
    {/each}
  </div>
</div>
