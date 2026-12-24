<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { createTabNavController } from "@cofob/design-system-css";
  import { cx, uniqueKeys } from "../internal.js";
  import type { DensityProps, LinkItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
    links: readonly LinkItem[];
    label: string;
  }

  let { links, label, density, class: className, ...rest }: Props = $props();

  const keys = $derived(uniqueKeys(links.map((link) => link.href)));
  const current = $derived(links.find((link) => link.current)?.href);
  let root: HTMLElement;

  $effect(() => {
    void current;
    const controller = createTabNavController(root);
    return () => controller.destroy();
  });
</script>

<nav
  aria-label={label}
  {...rest}
  bind:this={root}
  class={cx("cf-tab-nav", className)}
  data-density={density}
  data-cf-tab-nav
  data-cf-tab-nav-managed="true"
>
  <ul class="cf-tabs__list">
    {#each links as link, index (keys[index])}
      <li>
        <a
          class="cf-tabs__tab"
          href={link.href}
          aria-current={link.current ? "page" : undefined}
          target={link.external ? "_blank" : undefined}
          rel={link.external ? "noreferrer noopener" : undefined}
          >{link.label}{#if link.external}<span class="cf-visually-hidden">&nbsp;(opens in a new tab)</span
            >{/if}</a
        >
      </li>
    {/each}
  </ul>
</nav>
