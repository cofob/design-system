<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { followsLink, keepSidebarFocus, VIEWPORT_QUERIES } from "@cofob/design-system-css";
  import { cx, uniqueKeys } from "../internal.js";
  import { useMediaQuery } from "../media-query.svelte.js";
  import type { DensityProps, SidebarGroup } from "../types.js";
  import Drawer from "./Drawer.svelte";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    groups: readonly SidebarGroup[];
    label?: string;
    header?: Snippet;
    footer?: Snippet;
    /** Text of the button that opens the navigation on a narrow screen. */
    triggerLabel?: string;
    closeLabel?: string;
  }

  const id = $props.id();

  let {
    groups,
    label = "Navigation",
    header,
    footer,
    triggerLabel = "Menu",
    closeLabel = "Close menu",
    density,
    class: className,
    ...rest
  }: Props = $props();

  let root: HTMLDivElement;
  let open = $state(false);
  let toggled = $state<Record<string, boolean>>({});
  const wide = useMediaQuery(VIEWPORT_QUERIES.md);
  $effect(() => {
    if (!wide.current || !open) return;
    const restoreFocus = keepSidebarFocus(root);
    open = false;
    void tick().then(restoreFocus);
  });

  const isExpanded = (group: SidebarGroup) =>
    toggled[group.id] ?? (group.defaultOpen !== false || group.links.some((link) => link.current));
</script>

{#snippet list(group: SidebarGroup, labelId?: string)}
  {@const keys = uniqueKeys(group.links.map((link) => link.href))}
  <ul class="cf-sidebar__list" aria-labelledby={labelId}>
    {#each group.links as link, index (keys[index])}
      <li>
        <a
          class="cf-sidebar__link"
          href={link.href}
          aria-current={link.current ? "page" : undefined}
          target={link.external ? "_blank" : undefined}
          rel={link.external ? "noreferrer noopener" : undefined}
        >
          {#if link.icon}
            <span class="cf-sidebar__icon" aria-hidden="true">{@render link.icon()}</span>
          {/if}
          <span class="cf-sidebar__label"
            >{link.label}{#if link.external}<span class="cf-visually-hidden">&nbsp;(opens in a new tab)</span
              >{/if}</span
          >
          {#if link.badge !== undefined}
            <span class="cf-badge cf-sidebar__badge" data-size="sm">{link.badge}</span>
          {/if}
        </a>
      </li>
    {/each}
  </ul>
{/snippet}

{#snippet nav()}
  <!-- The click handler only closes the drawer. The links work without it. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <nav
    class="cf-sidebar__nav"
    aria-label={label}
    onclick={(event) => {
      if (followsLink(event)) open = false;
    }}
  >
    {#if header}<div class="cf-sidebar__header">{@render header()}</div>{/if}
    {#each groups as group (group.id)}
      {#if group.collapsible && group.label}
        <details
          class="cf-sidebar__group"
          open={isExpanded(group)}
          ontoggle={(event) => {
            const next = event.currentTarget.open;
            if (next !== isExpanded(group)) toggled[group.id] = next;
          }}
        >
          <summary class="cf-sidebar__group-label">{group.label}</summary>
          {@render list(group)}
        </details>
      {:else}
        {@const labelId = `cf-sidebar-${id}-${encodeURIComponent(group.id)}`}
        <div class="cf-sidebar__group">
          {#if group.label}<p class="cf-sidebar__group-label" id={labelId}>{group.label}</p>{/if}
          {@render list(group, group.label ? labelId : undefined)}
        </div>
      {/if}
    {/each}
    {#if footer}<div class="cf-sidebar__footer">{@render footer()}</div>{/if}
  </nav>
{/snippet}

<div
  bind:this={root}
  {...rest}
  class={cx("cf-sidebar", className)}
  data-density={density}
  data-cf-sidebar
  data-cf-sidebar-managed="true"
>
  {#if !open}{@render nav()}{/if}
  <Drawer bind:open side="left" title={label} {closeLabel}>
    {#snippet trigger({ open: show, expanded, controls })}
      <button
        type="button"
        class="cf-button cf-sidebar__toggle"
        data-variant="secondary"
        aria-haspopup="dialog"
        aria-controls={controls}
        aria-expanded={expanded}
        onclick={show}>{triggerLabel}</button
      >
    {/snippet}
    {#if open}{@render nav()}{/if}
  </Drawer>
</div>
