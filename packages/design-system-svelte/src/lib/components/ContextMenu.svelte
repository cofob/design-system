<script lang="ts">
  import { createContextMenuController, getContextMenuPosition } from "@cofob/design-system-css";
  import type { MenuPosition } from "@cofob/design-system-css";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, menuTabStop, runComposedEventHandlers } from "../internal.js";
  import type { DensityProps, MenuGroup, MenuItem, Size } from "../types.js";
  import MenuEntries from "./MenuEntries.svelte";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** Accessible name of the menu. */
    label: string;
    items: readonly (MenuItem | MenuGroup)[];
    /** Area that opens the menu. */
    children?: Snippet;
    /** Point in the window where the menu is open, or null while it is closed. */
    position?: MenuPosition | null;
    onPositionChange?: (position: MenuPosition | null) => void;
    /** Called after the menu has closed and the focus has returned. */
    onSelect?: (item: MenuItem) => void;
    size?: Size;
  }

  const generatedId = $props.id();

  let {
    label,
    items,
    children,
    position = $bindable(null),
    onPositionChange,
    onSelect,
    size = "md",
    density,
    class: className,
    id,
    onkeydown,
    ...rest
  }: Props = $props();

  const menuId = $derived(id ?? `cf-context-menu-${generatedId}`);
  const x = $derived(position?.x);
  const y = $derived(position?.y);
  let menu: HTMLDivElement;
  let controller: ReturnType<typeof createContextMenuController> | undefined;
  let activeId = $state<string>();

  function setPosition(next: MenuPosition | null) {
    if (position === next) return;
    position = next;
    onPositionChange?.(next);
  }

  onMount(() => {
    controller = createContextMenuController(menu, { managed: true, onPositionChange: setPosition });
    return () => controller?.destroy();
  });
  // After the render, so that the items can depend on what was clicked.
  $effect(() => {
    if (x === undefined || y === undefined) controller?.close();
    else controller?.open({ x, y });
  });

  function openAtEvent(event: MouseEvent) {
    if (event.defaultPrevented) return;
    const next = getContextMenuPosition(event);
    if (!next) return;
    event.preventDefault();
    setPosition(next);
  }

  function select(item: MenuItem, event: MouseEvent & { currentTarget: HTMLElement }) {
    // Some browsers do not focus a clicked button.
    if (item.keepOpen) event.currentTarget.focus();
    else controller?.close();
    onSelect?.(item);
  }
</script>

<div class="cf-context-menu" data-density={density} role="presentation" oncontextmenu={openAtEvent}>
  {@render children?.()}
  <div
    bind:this={menu}
    id={menuId}
    class={cx("cf-menu", className)}
    role="menu"
    aria-label={label}
    popover="manual"
    tabindex="-1"
    data-state="closed"
    data-size={size}
    onkeydown={(event) =>
      runComposedEventHandlers(event, onkeydown, (current) => controller?.handleKey(current), true)}
    {...rest}
  >
    <MenuEntries
      entries={items}
      id={menuId}
      {size}
      tabStop={menuTabStop(items, activeId)}
      onItemFocus={(itemId) => (activeId = itemId)}
      onItemClick={select}
    />
  </div>
</div>
