<script lang="ts">
  import { AnimatedEmoji } from "@cofob/design-system-svelte";
  import type { ComponentProps } from "svelte";

  import { resolveAnimatedEmoji } from "../shared.js";
  import type { AnimatedEmojiAsset as Asset } from "../types.js";

  interface Props extends Omit<ComponentProps<typeof AnimatedEmoji>, "emoji" | "alt"> {
    asset: Asset;
    alt?: string;
    assetBaseUrl?: string;
  }

  let { asset, alt = asset.emoji, assetBaseUrl, repaint = asset.needsRepainting, ...rest }: Props = $props();
  let emoji = $derived(resolveAnimatedEmoji(asset, assetBaseUrl));
</script>

<AnimatedEmoji {...rest} {emoji} {alt} {repaint} />
