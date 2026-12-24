<script lang="ts">
  import { Heading, InlineEmoji } from "@cofob/design-system-svelte";

  const fox = {
    src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
    alt: "fox",
    width: 192,
    height: 192,
  };
</script>

<Heading level={2}>Fox <InlineEmoji image={fox} alt="" /></Heading>
