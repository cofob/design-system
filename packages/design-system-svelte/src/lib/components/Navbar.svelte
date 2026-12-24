<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import {
    createNavbarController,
    type NavbarCollapseAt,
    type NavbarController,
    type NavbarMenuVariant,
    type NavbarSurface,
  } from "@cofob/design-system-css";
  import { cx, uniqueKeys } from "../internal.js";
  import type { DensityProps, LinkItem } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLElement>, "children">, DensityProps {
    brand?: string;
    brandLabel?: string;
    brandHref?: string;
    links?: readonly LinkItem[];
    open?: boolean;
    actions?: Snippet;
    brandContent?: Snippet;
    menuLabel?: string;
    menuToggleLabel?: string;
    collapseAt?: NavbarCollapseAt;
    menuVariant?: NavbarMenuVariant;
    surface?: NavbarSurface;
    /** Keeps the bar at the top while its parent scrolls. */
    sticky?: boolean;
    onOpenChange?: (open: boolean) => void;
  }

  let {
    brand = "cofob",
    brandLabel,
    brandHref = "/",
    links = [],
    open = $bindable(false),
    actions,
    brandContent,
    menuLabel = "Main navigation",
    menuToggleLabel = "Menu",
    collapseAt = "mobile",
    menuVariant = "floating",
    surface = "solid",
    sticky = false,
    onOpenChange,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const keys = $derived(uniqueKeys(links.map((link) => link.href)));
  let root: HTMLElement;
  let controller: NavbarController | undefined;

  function handleOpenChange(next: boolean) {
    if (next === open) return;
    open = next;
    onOpenChange?.(next);
  }

  function handleToggle(event: Event) {
    handleOpenChange((event.currentTarget as HTMLDetailsElement).open);
  }

  onMount(() => {
    controller = createNavbarController(root, { initialOpen: open, onOpenChange: handleOpenChange });
    return () => controller?.destroy();
  });
</script>

<nav
  bind:this={root}
  class={cx("cf-navbar", className)}
  data-density={density}
  data-cf-navbar
  data-cf-navbar-managed="true"
  data-collapse-at={collapseAt}
  data-menu-variant={menuVariant}
  data-surface={surface}
  data-sticky={sticky || undefined}
  data-state={open ? "open" : "closed"}
  aria-label={menuLabel}
  {...rest}
>
  <a class="cf-navbar__brand" href={brandHref} aria-label={brandLabel ?? `${brand} home`}>
    {#if brandContent}{@render brandContent()}{:else}{brand}{/if}
  </a>
  <details class="cf-navbar__mobile" data-cf-navbar-disclosure {open} ontoggle={handleToggle}>
    <summary class="cf-navbar__menu-trigger" data-cf-navbar-trigger aria-expanded={open}>
      <span class="cf-navbar__menu-icon" aria-hidden="true"></span>
      <span class="cf-visually-hidden">{menuToggleLabel}</span>
    </summary>
  </details>
  <div class="cf-navbar__navigation" data-cf-navbar-panel>
    {#if links.length > 0}<ul class="cf-navbar__links">
        {#each links as link, index (keys[index])}
          <li>
            <a
              class="cf-navbar__link"
              href={link.href}
              aria-current={link.current ? "page" : undefined}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noreferrer" : undefined}
            >
              {link.label}
            </a>
          </li>
        {/each}
      </ul>{/if}
    {#if actions}<div class="cf-navbar__actions">{@render actions()}</div>{/if}
  </div>
</nav>
