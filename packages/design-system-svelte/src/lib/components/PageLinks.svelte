<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps, PageLink } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    previous?: PageLink;
    next?: PageLink;
    /** Accessible name of the navigation. */
    label?: string;
  }

  let {
    previous,
    next,
    label = "Previous and next page",
    density,
    class: className,
    ...rest
  }: Props = $props();

  const links = $derived([
    { link: previous, rel: "prev", text: "Previous" },
    { link: next, rel: "next", text: "Next" },
  ]);
</script>

{#if previous || next}
  <nav class={cx("cf-page-links", className)} aria-label={label} data-density={density} {...rest}>
    {#each links as { link, rel, text } (rel)}
      {#if link}
        <a class="cf-page-links__link" href={link.href} {rel}>
          <span class="cf-page-links__label">{link.label ?? text}</span>
          <span class="cf-page-links__title">{link.title}</span>
        </a>
      {/if}
    {/each}
  </nav>
{/if}
