<script lang="ts">
  import { createScrollFocusController, restoreFocus } from "@cofob/design-system-css";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, ownsFocus, runComposedEventHandlers } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";

  interface TriggerControls {
    open: () => void;
    expanded: boolean;
    controls: string;
  }

  interface Props
    extends Omit<HTMLAttributes<HTMLDialogElement>, "children" | "open" | "title">, DensityProps {
    open?: boolean;
    defaultOpen?: boolean;
    title?: string;
    description?: string;
    closeLabel?: string;
    size?: Size;
    fullScreenOnMobile?: boolean;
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
    closeLabel = "Close dialog",
    size = "md",
    fullScreenOnMobile = false,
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

  const dialogId = $derived(id ?? `cf-dialog-${generatedId}`);
  const titleId = $derived(`${dialogId}-title`);
  const descriptionId = $derived(`${dialogId}-description`);
  let dialog: HTMLDialogElement;
  let body: HTMLDivElement;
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

  function close() {
    setOpen(false);
  }

  function sync() {
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus = document.activeElement;
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }

  $effect(sync);

  onMount(() => {
    const controller = createScrollFocusController(body);
    return () => controller.destroy();
  });

  onMount(() => {
    const element = dialog;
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
      if (!dialog || dialog.open) return;
      setOpen(false);
      if (ownsFocus(dialog)) restoreFocus(returnFocus);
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
        if (event.target !== dialog) return;
        event.preventDefault();
        setOpen(false);
      },
      true,
    );
  }

  function handleClick(event: ClickEvent) {
    // A drag that starts inside and ends on the backdrop also reports the dialog as the click target.
    const onBackdrop = event.target === dialog && !pressStartedInside;
    pressStartedInside = false;
    runComposedEventHandlers(event, onclick, () => onBackdrop && close(), true);
  }
</script>

{#if trigger}{@render trigger({ open: show, expanded: open, controls: dialogId })}{/if}
<dialog
  bind:this={dialog}
  id={dialogId}
  class={cx("cf-dialog", className)}
  data-density={density}
  data-state={open ? "open" : "closed"}
  data-size={size}
  data-full-screen-on-mobile={fullScreenOnMobile || undefined}
  aria-label={title ? undefined : "Dialog"}
  aria-labelledby={title ? titleId : undefined}
  aria-describedby={description ? descriptionId : undefined}
  onclose={handleClose}
  oncancel={handleCancel}
  onclick={handleClick}
  onpointerdowncapture={(event) => (pressStartedInside = event.target !== dialog)}
  {...rest}
>
  <div class="cf-dialog__surface">
    <header class="cf-dialog__header">
      <div>
        {#if title}<h2 id={titleId} class="cf-dialog__title">{title}</h2>{/if}
        {#if description}<p id={descriptionId} class="cf-dialog__description">{description}</p>{/if}
      </div>
      <button type="button" class="cf-dialog__close" aria-label={closeLabel} onclick={close}
        ><span aria-hidden="true">×</span></button
      >
    </header>
    <div bind:this={body} class="cf-dialog__body">{@render children?.()}</div>
    {#if footer}<footer class="cf-dialog__footer">{@render footer()}</footer>{/if}
  </div>
</dialog>
