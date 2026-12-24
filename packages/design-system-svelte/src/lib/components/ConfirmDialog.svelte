<script lang="ts">
  import { CONFIRM_ERROR_MESSAGE, restoreFocus } from "@cofob/design-system-css";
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
    extends Omit<HTMLAttributes<HTMLDialogElement>, "children" | "open" | "title" | "role">, DensityProps {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: Snippet<[TriggerControls]>;
    title: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: "neutral" | "danger";
    onConfirm?: () => unknown;
    formatError?: (error: unknown) => string;
    children?: Snippet;
  }

  type CloseEvent = Parameters<NonNullable<Props["onclose"]>>[0];
  type CancelEvent = Parameters<NonNullable<Props["oncancel"]>>[0];

  const generatedId = $props.id();

  let {
    defaultOpen = false,
    open = $bindable(defaultOpen),
    onOpenChange,
    trigger,
    title,
    description,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    tone = "neutral",
    onConfirm,
    formatError = () => CONFIRM_ERROR_MESSAGE,
    children,
    density,
    class: className,
    id,
    onclose,
    oncancel,
    ...rest
  }: Props = $props();

  const dialogId = $derived(id ?? `cf-confirm-dialog-${generatedId}`);
  const titleId = $derived(`${dialogId}-title`);
  const descriptionId = $derived(`${dialogId}-description`);
  let dialog: HTMLDialogElement;
  let cancelButton: HTMLButtonElement;
  let confirmButton: HTMLButtonElement;
  let pending = $state(false);
  let error = $state("");
  let returnFocus: Element | null = null;
  /** Identifies the running action. A result that arrives after the dialog closes is ignored. */
  let running: symbol | null = null;

  function setOpen(next: boolean) {
    if (open === next) return;
    open = next;
    onOpenChange?.(next);
  }

  function close() {
    if (!running) setOpen(false);
  }

  function reset() {
    running = null;
    pending = false;
    error = "";
  }

  function sync() {
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus = document.activeElement;
      dialog.showModal();
      (tone === "danger" ? cancelButton : confirmButton).focus();
    }
    if (!open) {
      reset();
      if (dialog.open) dialog.close();
    }
  }

  $effect(sync);

  onMount(() => {
    const element = dialog;
    return () => {
      running = null;
      // Unmounting an open dialog fires no close event.
      if (!element.open) return;
      queueMicrotask(() => {
        if (!element.isConnected && document.activeElement === document.body) restoreFocus(returnFocus);
      });
    };
  });

  async function confirm() {
    if (running) return;
    const run = Symbol("confirm");
    running = run;
    error = "";
    try {
      const result = onConfirm?.();
      if (typeof (result as PromiseLike<unknown> | undefined)?.then === "function") {
        pending = true;
        await result;
      }
      if (running !== run) return;
      reset();
      setOpen(false);
    } catch (reason) {
      if (running !== run) return;
      reset();
      error = formatError(reason);
    }
  }

  function handleClose(event: CloseEvent) {
    runComposedEventHandlers(event, onclose, () => {
      // The event is late, so the dialog can already be open again.
      if (event.target !== dialog || dialog.open) return;
      close();
      if (ownsFocus(dialog)) restoreFocus(returnFocus);
      // The browser can close the dialog during the action, and a binding can refuse the change.
      sync();
    });
  }

  function handleCancel(event: CancelEvent) {
    runComposedEventHandlers(
      event,
      oncancel,
      () => {
        if (event.target !== dialog) return;
        event.preventDefault();
        close();
      },
      true,
    );
  }
</script>

{#if trigger}{@render trigger({ open: () => setOpen(true), expanded: open, controls: dialogId })}{/if}
<dialog
  bind:this={dialog}
  id={dialogId}
  role="alertdialog"
  class={cx("cf-dialog", "cf-confirm-dialog", className)}
  data-density={density}
  data-state={open ? "open" : "closed"}
  aria-labelledby={titleId}
  aria-describedby={description ? descriptionId : undefined}
  onclose={handleClose}
  oncancel={handleCancel}
  {...rest}
>
  <div class="cf-dialog__surface">
    <header class="cf-dialog__header">
      <div>
        <h2 id={titleId} class="cf-dialog__title">{title}</h2>
        {#if description}<p id={descriptionId} class="cf-dialog__description">{description}</p>{/if}
      </div>
    </header>
    {#if children}<div class="cf-dialog__body">{@render children()}</div>{/if}
    {#if error}<p class="cf-confirm-dialog__error" role="alert">{error}</p>{/if}
    <footer class="cf-dialog__footer">
      <button
        bind:this={cancelButton}
        type="button"
        class="cf-button"
        data-variant="secondary"
        aria-disabled={pending || undefined}
        onclick={close}>{cancelLabel}</button
      >
      <button
        bind:this={confirmButton}
        type="button"
        class="cf-button"
        data-variant={tone === "danger" ? "danger" : "primary"}
        data-loading={pending || undefined}
        aria-disabled={pending || undefined}
        aria-busy={pending || undefined}
        onclick={confirm}
      >
        {#if pending}<span class="cf-button__spinner" aria-hidden="true"></span>{/if}
        <span class="cf-button__label">{confirmLabel}</span>
      </button>
    </footer>
  </div>
</dialog>
