<script lang="ts">
  import { Grid, ResponsiveImage } from "@cofob/design-system-svelte";

  const image = {
    src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
    alt: "A fox",
    width: 192,
    height: 192,
  };
</script>

<Grid columns={2}>
  <ResponsiveImage {image} aspectRatio="16 / 9" caption="Cover" />
  <ResponsiveImage {image} aspectRatio="16 / 9" fit="contain" caption="Contain" />
</Grid>
