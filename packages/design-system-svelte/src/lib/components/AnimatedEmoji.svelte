<script lang="ts">
  import type { ComponentProps } from "svelte";
  import { cx } from "../internal.js";
  import type { AnimatedStickerModel } from "../types.js";
  import AnimatedSticker from "./AnimatedSticker.svelte";

  interface Props extends Omit<ComponentProps<typeof AnimatedSticker>, "sticker"> {
    emoji: AnimatedStickerModel;
    /** Replaces the color of a single-color emoji with the text color. */
    repaint?: boolean;
  }

  let {
    emoji,
    alt,
    repaint = false,
    playback = "auto",
    preload = "metadata",
    class: className,
    ...rest
  }: Props = $props();
</script>

<!-- An AnimatedSticker with the size of the text around it. -->
<AnimatedSticker
  aria-hidden={alt === "" ? true : undefined}
  {...rest}
  class={cx("cf-animated-emoji", className)}
  data-repaint={repaint ? "true" : undefined}
  sticker={emoji}
  {alt}
  {playback}
  {preload}
/>
