<script lang="ts">
  import { InlineEmoji } from "@cofob/design-system-svelte";
  import type { ComponentProps } from "svelte";

  import { resolveStaticEmoji } from "../shared.js";
  import type { StaticEmojiAsset as Asset } from "../types.js";

  interface Props extends Omit<ComponentProps<typeof InlineEmoji>, "image"> {
    asset: Asset;
    assetBaseUrl?: string;
  }

  let { asset, assetBaseUrl, repaint = asset.needsRepainting, ...rest }: Props = $props();
  let image = $derived(resolveStaticEmoji(asset, assetBaseUrl));
</script>

<InlineEmoji {...rest} {image} {repaint} />
