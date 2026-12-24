<script lang="ts">
  import { createMenuNavigation, createPopoverController, restoreFocus } from "@cofob/design-system-css";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, focusableSelector, menuTabStop, ownsFocus, runComposedEventHandlers } from "../internal.js";
  import type { DensityProps, MenuGroup, MenuItem, Size } from "../types.js";

  import MenuEntries from "./MenuEntries.svelte";

  interface TriggerControls {
    open: (focus?: "first" | "last") => void;
    toggle: () => void;
    expanded: boolean;
    controls: string;
    id: string;
    onkeydown: (event: KeyboardEvent) => void;
  }

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    open?: boolean;
    defaultOpen?: boolean;
    label?: string;
    placement?: "top" | "right" | "bottom" | "left";
    size?: Size;
    items: readonly (MenuItem | MenuGroup)[];
    trigger?: Snippet<[TriggerControls]>;
    onSelect?: (item: MenuItem) => void;
    onOpenChange?: (open: boolean) => void;
  }

  type MenuToggleEvent = Parameters<NonNullable<Props["ontoggle"]>>[0];
  type MenuKeyboardEvent = Parameters<NonNullable<Props["onkeydown"]>>[0];

  const generatedId = $props.id();

  let {
    defaultOpen = false,
    open = $bindable(defaultOpen),
    label = "Open menu",
    placement = "bottom",
    size = "md",
    items: entries,
    trigger,
    onSelect,
    onOpenChange,
    density,
    class: className,
    id,
    popover: popoverMode = "manual",
    ontoggle,
    onkeydown,
    ...rest
  }: Props = $props();

  const menuId = $derived(id ?? `cf-menu-${generatedId}`);
  const triggerId = $derived(`${menuId}-trigger`);
  let menu: HTMLDivElement;
  let anchor: HTMLDivElement;
  let nativePopover = $state(true);
  let activeId = $state<string>();
  let navigation: ReturnType<typeof createMenuNavigation> | undefined;
  let returnFocus: Element | null = null;
  let restoreFocusOnClose = false;

  onMount(() => {
    nativePopover = "showPopover" in HTMLElement.prototype;
    navigation = createMenuNavigation(menu, {
      onClose({ key }) {
        // Focus returns to the trigger first, so Tab continues from there.
        if (key === "Tab") focusTrigger();
        hide(key !== "Tab");
      },
    });
    return () => navigation?.destroy();
  });

  function setOpen(next: boolean) {
    if (open === next) return;
    open = next;
    onOpenChange?.(next);
  }

  function rememberFocus() {
    returnFocus = ownsFocus(menu) ? null : document.activeElement;
  }

  function show(focus: "first" | "last" = "first") {
    setOpen(true);
    sync();
    queueMicrotask(() => navigation?.focusItem(focus));
  }

  function focusTrigger() {
    restoreFocus(returnFocus ?? anchor?.querySelector(focusableSelector));
  }

  function restoreTriggerFocus() {
    queueMicrotask(() => {
      if (ownsFocus(menu)) focusTrigger();
    });
  }

  function hide(returnToTrigger = true) {
    restoreFocusOnClose = returnToTrigger;
    setOpen(false);
    if (nativePopover) {
      if (!open && menu?.matches(":popover-open")) menu.hidePopover();
    } else {
      if (restoreFocusOnClose) restoreTriggerFocus();
      restoreFocusOnClose = false;
    }
  }

  function toggle() {
    if (open || (nativePopover && menu?.matches(":popover-open"))) hide();
    else show();
  }

  function sync() {
    if (!menu || !nativePopover) return;
    if (open && !menu.matches(":popover-open")) {
      rememberFocus();
      menu.showPopover();
    }
    if (!open && menu.matches(":popover-open")) {
      restoreFocusOnClose = true;
      menu.hidePopover();
    }
  }

  $effect(sync);

  $effect(() => {
    if (!open) navigation?.closeSubmenus();
  });

  $effect(() => {
    if (!open || !menu || !anchor) return;
    const controller = createPopoverController(menu, { triggers: [], anchor, placement });
    return () => controller.destroy();
  });

  function handleTriggerKeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      show("first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      show("last");
    }
  }

  function handleKeydown(event: MenuKeyboardEvent) {
    runComposedEventHandlers(event, onkeydown, (current) => navigation?.handleKey(current), true);
  }

  function select(item: MenuItem, event: MouseEvent & { currentTarget: HTMLElement }) {
    onSelect?.(item);
    // Some browsers do not focus a clicked button.
    if (item.keepOpen) event.currentTarget.focus();
    else {
      navigation?.closeSubmenus();
      hide(true);
    }
  }

  function handleToggle(event: MenuToggleEvent) {
    runComposedEventHandlers(event, ontoggle, (currentEvent) => {
      const next = (currentEvent as Event & { newState?: string }).newState === "open";
      setOpen(next);
      if (!next && restoreFocusOnClose) restoreTriggerFocus();
      if (!next) restoreFocusOnClose = false;
      // A binding can refuse the change after the platform has already applied it.
      if (open !== next) sync();
    });
  }
</script>

<div class="cf-dropdown-menu-root" data-density={density}>
  <div bind:this={anchor} class="cf-dropdown-menu__anchor">
    {#if trigger}
      {@render trigger({
        open: show,
        toggle,
        expanded: open,
        controls: menuId,
        id: triggerId,
        onkeydown: handleTriggerKeydown,
      })}
    {:else}
      <button
        id={triggerId}
        type="button"
        class="cf-button"
        data-variant="secondary"
        aria-haspopup="menu"
        aria-controls={menuId}
        aria-expanded={open}
        onclick={toggle}
        onkeydown={handleTriggerKeydown}>{label}</button
      >
    {/if}
  </div>
  <div
    bind:this={menu}
    id={menuId}
    class={cx("cf-menu", "cf-dropdown-menu", className)}
    popover={popoverMode}
    role="menu"
    aria-label={label}
    data-state={open ? "open" : "closed"}
    data-cf-fallback-open={!nativePopover && open ? "true" : undefined}
    data-cf-positioned="anchor"
    data-placement={placement}
    data-size={size}
    hidden={!nativePopover && !open}
    ontoggle={handleToggle}
    onkeydown={handleKeydown}
    {...rest}
  >
    <MenuEntries
      {entries}
      id={menuId}
      {size}
      tabStop={menuTabStop(entries, activeId)}
      onItemFocus={(itemId) => (activeId = itemId)}
      onItemClick={select}
    />
  </div>
</div>
