<script lang="ts">
  import { createToastLayer, type ToastLayer } from "@cofob/design-system-css";
  import { getContext, onMount } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import {
    activeToastScope,
    dismissToast,
    finishToastDismissal,
    registerToastViewport,
    TOAST_SCOPE,
    toasts,
  } from "../toast.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
    label?: string;
    closeLabel?: string;
  }

  let {
    position = "bottom-right",
    label = "Notifications",
    closeLabel = "Dismiss notification",
    density,
    class: className,
    ...rest
  }: Props = $props();
  // Viewports outside a provider share one scope.
  const scope = getContext<string | undefined>(TOAST_SCOPE) ?? "page";
  const items = $derived($toasts.filter((item) => (item.scope ?? $activeToastScope) === scope));
  let viewport: HTMLDivElement;
  let layer: ToastLayer | null = null;

  onMount(() => {
    const unregister = registerToastViewport(scope);
    const current = createToastLayer(viewport);
    layer = current;
    return () => {
      layer = null;
      current.destroy();
      unregister();
    };
  });
  $effect(() => {
    void items;
    layer?.update();
  });
</script>

<!-- The list moves into an open modal dialog, so it needs a parent of its own. -->
<div class="cf-toast-root">
  <div
    bind:this={viewport}
    class={cx("cf-toast-viewport", className)}
    data-density={density}
    data-position={position}
    role="region"
    aria-label={label}
    aria-live="polite"
    {...rest}
  >
    {#each items as item (item.id)}
      <div
        class="cf-toast"
        data-cf-toast-id={item.id}
        data-state={item.state}
        data-tone={item.tone ?? "neutral"}
        role={item.tone === "danger" ? "alert" : "status"}
        onanimationend={(event) => {
          if (event.target === event.currentTarget && item.state === "closed") finishToastDismissal(item.id);
        }}
      >
        <div class="cf-toast__content">
          <p class="cf-toast__title">
            {#if item.pending}<span class="cf-spinner" data-size="sm" aria-hidden="true"
              ></span>{/if}{item.title}
          </p>
          {#if typeof item.description === "string"}
            <p class="cf-toast__description">{item.description}</p>
          {:else if item.description}
            <div class="cf-toast__description">{@render item.description()}</div>
          {/if}
        </div>
        {#if item.actionLabel}
          <button
            type="button"
            class="cf-toast__action"
            onclick={() => {
              item.onAction?.();
              dismissToast(item.id);
            }}>{item.actionLabel}</button
          >
        {/if}
        <button
          type="button"
          class="cf-toast__close"
          aria-label={closeLabel}
          onclick={() => dismissToast(item.id)}>×</button
        >
      </div>
    {/each}
  </div>
</div>
