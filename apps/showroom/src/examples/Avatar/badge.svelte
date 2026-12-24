<script lang="ts">
  import { Avatar, Inline } from "@cofob/design-system-svelte";

  const image = {
    src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
    alt: "Fox",
    width: 192,
    height: 192,
  };
</script>

<Inline gap="md">
  <Avatar name="Fox" {image} badge={4} badgeLabel="4 unread messages" />
  <Avatar name="Ada Lovelace" badge badgeLabel="online" />
</Inline>
