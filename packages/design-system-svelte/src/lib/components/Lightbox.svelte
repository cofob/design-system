<script lang="ts">
  import { createLightboxController, type LightboxController } from "@cofob/design-system-css";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLDivElement>, DensityProps {
    /** Open image, counted from 0. Null means closed. */
    index?: number | null;
    label?: string;
    closeLabel?: string;
    previousLabel?: string;
    nextLabel?: string;
    children?: Snippet;
    onIndexChange?: (index: number | null) => void;
  }

  let {
    index = $bindable(null),
    label = "Image viewer",
    closeLabel = "Close",
    previousLabel = "Previous image",
    nextLabel = "Next image",
    children,
    onIndexChange,
    density,
    class: className,
    ...rest
  }: Props = $props();

  let root: HTMLDivElement;
  let controller: LightboxController | undefined;

  $effect(() => {
    controller = createLightboxController(root, {
      onIndexChange(next) {
        index = next;
        onIndexChange?.(next);
        // A binding can refuse the change.
        controller?.setIndex(index);
      },
    });
    return () => controller?.destroy();
  });

  $effect(() => controller?.setIndex(index));
</script>

<div
  {...rest}
  bind:this={root}
  class={cx("cf-lightbox", className)}
  data-density={density}
  data-cf-lightbox
  data-cf-lightbox-managed="true"
  data-label={label}
  data-close-label={closeLabel}
  data-previous-label={previousLabel}
  data-next-label={nextLabel}
>
  {@render children?.()}
</div>
