<!-- Items, groups, and submenus of DropdownMenu, ContextMenu, and MenuBar. -->
<script lang="ts">
  import type { MenuGroup, MenuItem, Size } from "../types.js";
  import MenuEntries from "./MenuEntries.svelte";
  import Shortcut from "./Shortcut.svelte";

  interface Props {
    entries: readonly (MenuItem | MenuGroup)[];
    /** ID of the menu, for the labels of the groups. */
    id: string;
    size: Size;
    /** Class of the items. Submenus always have the items of a menu. */
    itemClass?: string;
    /** The item that Tab reaches. */
    tabStop?: string | undefined;
    onItemFocus?: (id: string) => void;
    onItemClick: (item: MenuItem, event: MouseEvent & { currentTarget: HTMLElement }) => void;
  }

  let {
    entries,
    id,
    size,
    itemClass = "cf-menu__item cf-dropdown-menu__item",
    tabStop,
    onItemFocus,
    onItemClick,
  }: Props = $props();

  function click(item: MenuItem, event: MouseEvent & { currentTarget: HTMLElement }) {
    if (item.disabled) event.preventDefault();
    else if (!item.submenu) onItemClick(item, event);
  }

  // createMenuNavigation changes aria-expanded.
  const itemAttributes = (item: MenuItem) => ({
    class: itemClass,
    "data-menu-item-id": item.id,
    "data-tone": item.destructive ? "danger" : undefined,
    role: item.type ? `menuitem${item.type}` : "menuitem",
    tabindex: item.id === tabStop ? 0 : -1,
    "aria-checked": item.type ? Boolean(item.checked) : undefined,
    "aria-disabled": item.disabled || undefined,
    "aria-haspopup": item.submenu ? ("menu" as const) : undefined,
    "aria-expanded": item.submenu ? false : undefined,
    onfocus: () => {
      if (!item.disabled) onItemFocus?.(item.id);
    },
    onclick: (event: MouseEvent & { currentTarget: HTMLElement }) => click(item, event),
  });
</script>

{#each entries as entry, index (entry.id)}
  {#if "items" in entry}
    {@const labelId = `${id}-${encodeURIComponent(entry.id)}-label`}
    {@const next = entries[index + 1]}
    {#if index > 0}<div class="cf-menu__separator" role="separator"></div>{/if}
    <div role="group" aria-labelledby={entry.label ? labelId : undefined}>
      {#if entry.label}<div class="cf-menu__group-label" id={labelId}>{entry.label}</div>{/if}
      {#each entry.items as item (item.id)}{@render menuItem(item)}{/each}
    </div>
    {#if next && !("items" in next)}<div class="cf-menu__separator" role="separator"></div>{/if}
  {:else}
    {@render menuItem(entry)}
  {/if}
{/each}

{#snippet menuItem(item: MenuItem)}
  {#if item.href}
    <a href={item.disabled ? undefined : item.href} {...itemAttributes(item)}>{@render content(item)}</a>
  {:else}
    <button type="button" disabled={item.disabled} {...itemAttributes(item)}>{@render content(item)}</button>
  {/if}
  {#if item.submenu}
    <div
      class="cf-menu"
      role="menu"
      aria-label={item.label}
      popover="manual"
      tabindex="-1"
      data-state="closed"
      data-size={size}
    >
      <MenuEntries entries={item.submenu} id={`${id}-${encodeURIComponent(item.id)}`} {size} {onItemClick} />
    </div>
  {/if}
{/snippet}

{#snippet content(item: MenuItem)}
  {#if item.icon}<span class="cf-menu__icon" aria-hidden="true">{@render item.icon()}</span>{/if}
  <span class="cf-menu__label">{item.label}</span>
  {#if item.shortcut}<Shortcut class="cf-menu__shortcut" shortcut={item.shortcut} />{/if}
{/snippet}
