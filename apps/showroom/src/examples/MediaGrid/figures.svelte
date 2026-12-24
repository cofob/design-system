<script lang="ts">
  import { MediaGrid } from "@cofob/design-system-svelte";

  const photos = [
    {
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23bbf7d0' d='M0 0h16v9H0'/><path fill='%2315803d' d='m1 9 3-7 3 7 2-5 3 5 2-6 2 6'/></svg>",
      alt: "Green trees",
      caption: "Summer",
    },
    {
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23fdba74' d='M0 0h16v9H0'/><path fill='%23475569' d='m0 9 7-7 9 7'/></svg>",
      alt: "An orange sky",
      caption: "Autumn",
    },
  ];
</script>

<MediaGrid as="div">
  {#each photos as photo (photo.caption)}
    <figure>
      <img src={photo.src} alt={photo.alt} width="1280" height="720" loading="lazy" />
      <figcaption>{photo.caption}</figcaption>
    </figure>
  {/each}
</MediaGrid>
