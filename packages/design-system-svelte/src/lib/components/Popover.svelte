<script lang="ts">
  import { createPopoverController, restoreFocus } from "@cofob/design-system-css";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, focusableSelector, ownsFocus, runComposedEventHandlers } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface TriggerControls {
    open: () => void;
    toggle: () => void;
    expanded: boolean;
    controls: string;
  }

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "title">, DensityProps {
    open?: boolean;
    defaultOpen?: boolean;
    label?: string;
    placement?: "top" | "right" | "bottom" | "left";
    trigger?: Snippet<[TriggerControls]>;
    children?: Snippet;
    onOpenChange?: (open: boolean) => void;
  }

  type ToggleEvent = Parameters<NonNullable<Props["ontoggle"]>>[0];

  const generatedId = $props.id();

  let {
    defaultOpen = false,
    open = $bindable(defaultOpen),
    label = "Open popover",
    placement = "bottom",
    trigger,
    children,
    onOpenChange,
    density,
    class: className,
    popover: popoverMode = "manual",
    id,
    ontoggle,
    ...rest
  }: Props = $props();

  const popoverId = $derived(id ?? `cf-popover-${generatedId}`);
  let returnFocus: Element | null = null;
  let surface: HTMLDivElement;
  let anchor: HTMLDivElement;
  let nativePopover = $state(true);

  onMount(() => {
    nativePopover = "showPopover" in HTMLElement.prototype;
  });

  function setOpen(next: boolean) {
    if (open === next) return;
    open = next;
    onOpenChange?.(next);
  }

  function showNative() {
    if (surface.matches(":popover-open")) return;
    returnFocus = ownsFocus(surface) ? null : document.activeElement;
    surface.showPopover();
  }

  function hideNative() {
    if (!surface.matches(":popover-open")) return;
    const focusWasInside = surface.contains(document.activeElement);
    surface.hidePopover();
    if (focusWasInside) restoreFocus(returnFocus ?? anchor.querySelector(focusableSelector));
  }

  function show() {
    setOpen(true);
    sync();
  }

  function toggle() {
    setOpen(!open);
    sync();
  }

  function sync() {
    if (!surface || !nativePopover) return;
    if (open) showNative();
    else hideNative();
  }

  $effect(sync);

  $effect(() => {
    if (!open || !surface || !anchor) return;
    const controller = createPopoverController(surface, { triggers: [], anchor, placement });
    return () => controller.destroy();
  });

  function handleToggle(event: ToggleEvent) {
    runComposedEventHandlers(event, ontoggle, (currentEvent) => {
      const next = (currentEvent as Event & { newState: string }).newState === "open";
      setOpen(next);
      // A binding can refuse the change after the platform has already applied it.
      if (open !== next) sync();
    });
  }
</script>

<div class="cf-popover-root" data-density={density}>
  <div bind:this={anchor} class="cf-popover__anchor">
    {#if trigger}
      {@render trigger({ open: show, toggle, expanded: open, controls: popoverId })}
    {:else}
      <button
        type="button"
        class="cf-button"
        data-variant="secondary"
        aria-controls={popoverId}
        aria-expanded={open}
        onclick={toggle}>{label}</button
      >
    {/if}
  </div>
  <div
    bind:this={surface}
    id={popoverId}
    class={cx("cf-popover", className)}
    popover={popoverMode}
    data-state={open ? "open" : "closed"}
    data-cf-fallback-open={!nativePopover && open ? "true" : undefined}
    data-cf-positioned="anchor"
    data-placement={placement}
    hidden={!nativePopover && !open}
    ontoggle={handleToggle}
    {...rest}
  >
    {@render children?.()}
  </div>
</div>
