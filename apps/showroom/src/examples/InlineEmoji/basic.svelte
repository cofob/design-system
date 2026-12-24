<script lang="ts">
  import { InlineEmoji, Text } from "@cofob/design-system-svelte";

  const fox = {
    src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
    alt: "fox",
    width: 192,
    height: 192,
  };
</script>

<Text>The <InlineEmoji image={fox} /> is in the garden.</Text>
