<script lang="ts">
  import { Avatar } from "@cofob/design-system-svelte";

  const photo = {
    src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
    alt: "Fox",
    width: 192,
    height: 192,
  };
</script>

<Avatar name="Fox" image={photo} loading="eager" referrerpolicy="origin" />
