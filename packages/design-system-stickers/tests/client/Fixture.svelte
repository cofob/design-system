<script lang="ts">
  import { createAnimatedStickerComponent, createStaticStickerComponent } from "../../src/svelte/runtime.js";
  import type { AnimatedStickerAsset, StaticStickerAsset } from "../../src/types.js";

  let { image, animation }: { image: StaticStickerAsset; animation: AnimatedStickerAsset } = $props();
  const Image = $derived(createStaticStickerComponent(image));
  const Animation = $derived(createAnimatedStickerComponent(animation));
  let alt = $state("one");
  let rest: Record<string, string> = $state({});

  function change() {
    alt = "two";
    rest = { "data-late": "yes" };
  }
</script>

<button onclick={change}>Change</button>
<Image {alt} {...rest} />
<Animation {alt} playback="static" />
