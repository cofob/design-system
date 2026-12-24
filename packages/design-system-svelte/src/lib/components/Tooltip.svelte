<script lang="ts">
  import { createTooltipController } from "@cofob/design-system-css";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, focusableSelector } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "content">, DensityProps {
    content: string;
    placement?: "top" | "right" | "bottom" | "left";
    delay?: number;
    children?: Snippet;
  }

  const generatedId = $props.id();

  let {
    content,
    placement = "top",
    delay = 1000,
    children,
    density,
    class: className,
    id,
    ...rest
  }: Props = $props();

  const tooltipId = $derived(id ?? `cf-tooltip-${generatedId}`);
  let anchor: HTMLSpanElement;
  let surface: HTMLSpanElement;

  $effect(() => {
    const options = { delay, placement };
    let trigger: HTMLElement | null = null;
    let controller: ReturnType<typeof createTooltipController> | null = null;
    const connect = () => {
      const next = anchor.querySelector<HTMLElement>(focusableSelector) ?? anchor;
      if (next === trigger) return;
      controller?.destroy();
      trigger = next;
      controller = createTooltipController(surface, { triggers: trigger, ...options });
    };
    connect();
    // The child may swap its interactive element, for example when it leaves a loading state.
    const observer = new MutationObserver(connect);
    observer.observe(anchor, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      controller?.destroy();
    };
  });
</script>

<span class="cf-tooltip-root" data-density={density}>
  <span bind:this={anchor} class="cf-tooltip__trigger" aria-describedby={tooltipId}
    >{@render children?.()}</span
  >
  <span
    bind:this={surface}
    id={tooltipId}
    class={cx("cf-tooltip", className)}
    role="tooltip"
    popover="manual"
    data-state="closed"
    data-placement={placement}
    {...rest}>{content}</span
  >
</span>
