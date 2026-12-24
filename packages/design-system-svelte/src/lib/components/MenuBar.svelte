<script lang="ts">
  import { createMenuBarController } from "@cofob/design-system-css";
  import { onMount } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, menuTabStop, runComposedEventHandlers } from "../internal.js";
  import type { DensityProps, MenuItem, Size } from "../types.js";
  import MenuEntries from "./MenuEntries.svelte";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** Accessible name of the bar. */
    label: string;
    /** The items of the bar. An item with `submenu` opens a menu. */
    items: readonly MenuItem[];
    /** Called after the menu has closed and the focus has returned. */
    onSelect?: (item: MenuItem) => void;
    size?: Size;
  }

  const id = $props.id();

  let {
    label,
    items,
    onSelect,
    size = "md",
    density,
    class: className,
    onkeydown,
    ...rest
  }: Props = $props();

  let bar: HTMLDivElement;
  let controller: ReturnType<typeof createMenuBarController> | undefined;
  let activeId = $state<string>();

  onMount(() => {
    controller = createMenuBarController(bar, { managed: true });
    return () => controller?.destroy();
  });

  function select(item: MenuItem, event: MouseEvent & { currentTarget: HTMLElement }) {
    // Some browsers do not focus a clicked button.
    if (item.keepOpen) event.currentTarget.focus();
    else controller?.close();
    onSelect?.(item);
  }
</script>

<!-- The items take the focus, and the bar only handles their keys. -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div
  bind:this={bar}
  class={cx("cf-menu-bar", className)}
  role="menubar"
  aria-label={label}
  data-density={density}
  data-size={size}
  onkeydown={(event) =>
    runComposedEventHandlers(event, onkeydown, (current) => controller?.handleKey(current), true)}
  {...rest}
>
  <MenuEntries
    entries={items}
    {id}
    {size}
    itemClass="cf-menu-bar__item"
    tabStop={menuTabStop(items, activeId)}
    onItemFocus={(itemId) => (activeId = itemId)}
    onItemClick={select}
  />
</div>
