<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { createUptimeBarController, getUptimePeriodText, getUptimeSummary } from "@cofob/design-system-css";
  import type { UptimeBarController } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, UptimePeriod } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** Periods from the oldest to the newest. */
    periods: readonly UptimePeriod[];
    label: string;
    valueLabel?: string;
    /** Replaces the generated count of each status. */
    summary?: string;
  }

  const id = $props.id();
  let { periods, label, valueLabel, summary, density, class: className, ...rest }: Props = $props();
  const latest = $derived(periods.at(-1));
  const empty = $derived(periods.length === 0);
  // Svelte does not render `defaultValue` on the server.
  const initial = $derived(
    typeof document === "undefined" ? { value: periods.length - 1 } : { defaultValue: periods.length - 1 },
  );
  let root: HTMLElement;
  let controller: UptimeBarController | undefined;

  $effect(() => {
    if (empty) return;
    controller = createUptimeBarController(root);
    return () => {
      controller?.destroy();
      controller = undefined;
    };
  });
  $effect(() => {
    void periods;
    controller?.update();
  });
</script>

<div
  {...rest}
  bind:this={root}
  class={cx("cf-uptime-bar", className)}
  data-density={density}
  data-cf-uptime-bar
  data-cf-uptime-bar-managed="true"
>
  <div class="cf-uptime-bar__header">
    {#if empty}<span class="cf-uptime-bar__label">{label}</span>{:else}<label
        class="cf-uptime-bar__label"
        for={`${id}-input`}>{label}</label
      >{/if}
    {#if valueLabel}<span class="cf-uptime-bar__value">{valueLabel}</span>{/if}
  </div>
  {#if latest}
    <div class="cf-uptime-bar__track">
      <input
        class="cf-uptime-bar__input"
        id={`${id}-input`}
        type="range"
        min={0}
        max={periods.length - 1}
        {...initial}
        aria-valuetext={getUptimePeriodText(latest)}
        aria-describedby={`${id}-summary`}
      />
      <div class="cf-uptime-bar__periods" aria-hidden="true">
        {#each periods as period, index (index)}
          <span
            class="cf-uptime-bar__period"
            data-tone={period.tone ?? "neutral"}
            data-cf-uptime-period={getUptimePeriodText(period)}
          ></span>
        {/each}
      </div>
    </div>
  {/if}
  <div class="cf-uptime-bar__details">
    <span class="cf-uptime-bar__summary" id={`${id}-summary`}>{summary ?? getUptimeSummary(periods)}</span>
    <span class="cf-uptime-bar__detail" data-cf-uptime-detail aria-hidden="true"></span>
  </div>
</div>
