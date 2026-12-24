<script lang="ts">
  import { restoreFocus } from "@cofob/design-system-css";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, ownsFocus, runComposedEventHandlers } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface TriggerControls {
    open: () => void;
    expanded: boolean;
    controls: string;
  }

  interface Props
    extends Omit<HTMLAttributes<HTMLDialogElement>, "children" | "open" | "title">, DensityProps {
    open?: boolean;
    defaultOpen?: boolean;
    title: string;
    description?: string;
    closeLabel?: string;
    side?: "left" | "right" | "top" | "bottom";
    trigger?: Snippet<[TriggerControls]>;
    children?: Snippet;
    footer?: Snippet;
    onOpenChange?: (open: boolean) => void;
  }

  type CloseEvent = Parameters<NonNullable<Props["onclose"]>>[0];
  type ClickEvent = Parameters<NonNullable<Props["onclick"]>>[0];
  type CancelEvent = Parameters<NonNullable<Props["oncancel"]>>[0];

  const generatedId = $props.id();
  let {
    defaultOpen = false,
    open = $bindable(defaultOpen),
    title,
    description,
    closeLabel = "Close drawer",
    side = "right",
    trigger,
    children,
    footer,
    onOpenChange,
    density,
    class: className,
    id,
    onclose,
    oncancel,
    onclick,
    ...rest
  }: Props = $props();

  const drawerId = $derived(id ?? `cf-drawer-${generatedId}`);
  const titleId = $derived(`${drawerId}-title`);
  const descriptionId = $derived(`${drawerId}-description`);
  let drawer: HTMLDialogElement;
  let returnFocus: Element | null = null;
  let pressStartedInside = false;

  function setOpen(next: boolean) {
    if (open === next) return;
    open = next;
    onOpenChange?.(next);
  }

  function show() {
    setOpen(true);
  }

  function sync() {
    if (!drawer) return;
    if (open && !drawer.open) {
      returnFocus = document.activeElement;
      drawer.showModal();
    }
    if (!open && drawer.open) drawer.close();
  }

  $effect(sync);

  onMount(() => {
    const element = drawer;
    return () => {
      // Unmounting an open dialog fires no close event.
      if (!element.open) return;
      queueMicrotask(() => {
        if (!element.isConnected && document.activeElement === document.body) restoreFocus(returnFocus);
      });
    };
  });

  function handleClose(event: CloseEvent) {
    runComposedEventHandlers(event, onclose, () => {
      // The event is late, so the dialog can already be open again, or removed.
      if (!drawer || drawer.open) return;
      setOpen(false);
      if (ownsFocus(drawer)) restoreFocus(returnFocus);
      // A binding can refuse the change after the platform has already closed the dialog.
      sync();
    });
  }

  function handleCancel(event: CancelEvent) {
    runComposedEventHandlers(
      event,
      oncancel,
      () => {
        // A file input inside the dialog bubbles its own cancel event.
        if (event.target !== drawer) return;
        event.preventDefault();
        setOpen(false);
      },
      true,
    );
  }

  function handleClick(event: ClickEvent) {
    // A drag that starts inside and ends on the backdrop also reports the dialog as the click target.
    const onBackdrop = event.target === drawer && !pressStartedInside;
    pressStartedInside = false;
    runComposedEventHandlers(event, onclick, () => onBackdrop && setOpen(false), true);
  }
</script>

{#if trigger}{@render trigger({ open: show, expanded: open, controls: drawerId })}{/if}
<dialog
  bind:this={drawer}
  id={drawerId}
  class={cx("cf-drawer", className)}
  data-density={density}
  data-state={open ? "open" : "closed"}
  data-side={side}
  aria-labelledby={titleId}
  aria-describedby={description ? descriptionId : undefined}
  onclose={handleClose}
  oncancel={handleCancel}
  onclick={handleClick}
  onpointerdowncapture={(event) => (pressStartedInside = event.target !== drawer)}
  {...rest}
>
  <div class="cf-drawer__surface">
    <header class="cf-drawer__header">
      <div>
        <h2 id={titleId} class="cf-drawer__title">{title}</h2>
        {#if description}<p id={descriptionId} class="cf-drawer__description">{description}</p>{/if}
      </div>
      <button type="button" class="cf-drawer__close" aria-label={closeLabel} onclick={() => setOpen(false)}>
        <span aria-hidden="true">×</span>
      </button>
    </header>
    <div class="cf-drawer__body">{@render children?.()}</div>
    {#if footer}<footer class="cf-drawer__footer">{@render footer()}</footer>{/if}
  </div>
</dialog>
