<script lang="ts" module>
  const trendArrows = { up: "↑", down: "↓", flat: "→" } as const;
  const trendDirections = { up: "Up", down: "Down", flat: "No change" } as const;
  const trendTones = { neutral: "", success: ", favorable", danger: ", unfavorable" } as const;
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, Size, StatTrend } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    label: string | Snippet;
    value: string | number | Snippet;
    unit?: string;
    description?: string | Snippet;
    trend?: StatTrend;
    size?: Size;
  }

  let {
    label,
    value,
    unit,
    description,
    trend,
    size = "md",
    density,
    class: className,
    ...rest
  }: Props = $props();
  const trendTone = $derived(trend?.tone ?? "neutral");
</script>

<div class={cx("cf-stat", className)} data-density={density} data-size={size} {...rest}>
  <div class="cf-stat__label">
    {#if typeof label === "string"}{label}{:else}{@render label()}{/if}
  </div>
  <div class="cf-stat__value">
    {#if typeof value === "function"}{@render value()}{:else}{value}{/if}
    {#if unit}<span class="cf-stat__unit">{unit}</span>{/if}
  </div>
  {#if trend || description}
    <div class="cf-stat__meta">
      {#if trend}
        <span class="cf-stat__trend" data-direction={trend.direction} data-tone={trendTone}>
          <span class="cf-visually-hidden"
            >{`${trend.label ?? `${trendDirections[trend.direction]}${trendTones[trendTone]}`}: `}</span
          >
          <span aria-hidden="true">{trendArrows[trend.direction]}</span>
          <span>{trend.value}</span>
          {#if trendTone !== "neutral"}<span aria-hidden="true">{trendTone === "success" ? "✓" : "!"}</span
            >{/if}
        </span>
      {/if}
      {#if description}
        <span class="cf-stat__description"
          >{#if typeof description === "string"}{description}{:else}{@render description()}{/if}</span
        >
      {/if}
    </div>
  {/if}
</div>
