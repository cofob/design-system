<script lang="ts" module>
  import type { DensityProps, Tone } from "../types.js";

  const markers: Partial<Record<Tone, string>> = { info: "i", success: "✓", warning: "!", danger: "×" };
  const toneLabels: Partial<Record<Tone, string>> = {
    info: "Information",
    success: "Success",
    warning: "Warning",
    danger: "Error",
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLOlAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { TimelineItem } from "../types.js";

  interface Props extends HTMLOlAttributes, DensityProps {
    items?: readonly TimelineItem[];
    children?: Snippet;
  }

  let { items = [], children, density, class: className, ...rest }: Props = $props();
</script>

<ol class={cx("cf-timeline", className)} data-density={density} {...rest}>
  {#each items as item (item.id)}
    {@const tone = item.tone ?? "neutral"}
    {@const toneLabel = item.toneLabel ?? toneLabels[tone]}
    {@const time = item.time ?? item.dateTime}
    <li class="cf-timeline__item" data-tone={tone}>
      <span class="cf-timeline__marker" aria-hidden="true"
        >{#if item.marker}{#if typeof item.marker === "string"}{item.marker}{:else}{@render item.marker()}{/if}{:else if markers[tone]}{markers[
            tone
          ]}{/if}</span
      >
      <div class="cf-timeline__content">
        {#if time && item.dateTime}
          <time class="cf-timeline__time" datetime={item.dateTime}>{time}</time>
        {:else if time}
          <span class="cf-timeline__time">{time}</span>
        {/if}
        <div class="cf-timeline__title">
          {#if toneLabel}<span class="cf-visually-hidden">{`${toneLabel}: `}</span
            >{/if}{#if typeof item.title === "string"}{item.title}{:else}{@render item.title()}{/if}
        </div>
        {#if item.body}
          <div class="cf-timeline__body">
            {#if typeof item.body === "string"}{item.body}{:else}{@render item.body()}{/if}
          </div>
        {/if}
      </div>
    </li>
  {/each}
  {@render children?.()}
</ol>
