<script lang="ts">
  import { ResponsiveImage } from "@cofob/design-system-svelte";

  const image = {
    src: "/images/valley-1280.webp",
    srcset: "/images/valley-640.webp 640w, /images/valley-1280.webp 1280w",
    sizes: "(min-width: 48rem) 40rem, 100vw",
    alt: "A valley in the morning",
    width: 1280,
    height: 720,
  };
</script>

<ResponsiveImage {image} />
