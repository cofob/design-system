<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLDetailsAttributes } from "svelte/elements";
  import { cx, keepServerState } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLDetailsAttributes, "open">, DensityProps {
    heading: string | Snippet;
    open?: boolean;
    defaultOpen?: boolean;
    children?: Snippet;
    onOpenChange?: (open: boolean) => void;
    /** Animates the change of the height. */
    animate?: boolean;
  }

  const generatedId = $props.id();
  const contentId = `cf-disclosure-${generatedId}-content`;

  let {
    heading,
    defaultOpen = false,
    open = $bindable(defaultOpen),
    children,
    onOpenChange,
    animate = true,
    density,
    class: className,
    ontoggle,
    ...rest
  }: Props = $props();

  let content: HTMLDivElement;

  function setOpen(next: boolean) {
    open = next;
    onOpenChange?.(next);
  }

  function follow(details: HTMLDetailsElement) {
    if (details.open === open) return;
    setOpen(details.open);
    // A binding can refuse the change.
    details.open = open;
  }

  // The reader can open the element before Svelte runs.
  keepServerState(
    contentId,
    () => content,
    (element) => (element.parentElement as HTMLDetailsElement).open,
    (wasOpen) => {
      const details = content.parentElement as HTMLDetailsElement;
      details.open = wasOpen;
      follow(details);
    },
  );

  // The browser opens the element when its search or a link finds something inside.
  const handleToggle: Props["ontoggle"] = (event) => {
    ontoggle?.(event);
    follow(event.currentTarget);
  };
</script>

<details
  {...rest}
  class={cx("cf-disclosure", className)}
  data-density={density}
  data-animate={animate ? undefined : "false"}
  {open}
  ontoggle={handleToggle}
>
  <summary
    class="cf-disclosure__trigger"
    onclick={(event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      setOpen(!open);
    }}
    >{#if typeof heading === "string"}{heading}{:else}{@render heading()}{/if}<span
      class="cf-disclosure__icon"
      aria-hidden="true"
    ></span></summary
  >
  <div bind:this={content} id={contentId} class="cf-disclosure__content">{@render children?.()}</div>
</details>
