<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, uniqueKeys } from "../internal.js";
  import type { DensityProps, FooterGroup, LinkItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
    /** Null shows no brand. */
    brand?: string | null;
    description?: string;
    groups?: readonly FooterGroup[];
    links?: readonly LinkItem[];
    copyright?: string;
    children?: Snippet;
  }

  let {
    brand = "cofob",
    description,
    groups = [],
    links = [],
    copyright = `© ${new Date().getFullYear()} ${brand ?? ""}`.trim(),
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const groupKeys = $derived(uniqueKeys(groups.map((group) => group.title)));
  const linkKeys = $derived(uniqueKeys(links.map((link) => link.href)));
  const hasBrand = $derived(Boolean(brand || description || children));
</script>

<footer class={cx("cf-footer", className)} data-density={density} {...rest}>
  {#if hasBrand || groups.length > 0}
    <div class="cf-footer__main">
      {#if hasBrand}
        <div class="cf-footer__brand">
          {#if brand}<strong>{brand}</strong>{/if}
          {#if description}<p>{description}</p>{/if}
          {@render children?.()}
        </div>
      {/if}
      {#each groups as group, index (groupKeys[index])}
        {@const keys = uniqueKeys(group.links.map((link) => link.href))}
        <nav class="cf-footer__group" aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {#each group.links as link, linkIndex (keys[linkIndex])}
              <li>
                <a
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noreferrer" : undefined}>{link.label}</a
                >
              </li>
            {/each}
          </ul>
        </nav>
      {/each}
    </div>
  {/if}
  <div class="cf-footer__meta">
    <p>{copyright}</p>
    {#if links.length}
      <nav aria-label="Footer links">
        {#each links as link, index (linkKeys[index])}<a href={link.href}>{link.label}</a>{/each}
      </nav>
    {/if}
  </div>
</footer>
