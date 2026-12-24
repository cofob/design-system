<script lang="ts">
  import { MediaGrid } from "@cofob/design-system-svelte";

  const photos = [
    {
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23fdba74' d='M0 0h16v9H0'/><path fill='%23475569' d='m0 9 7-7 9 7'/></svg>",
      alt: "A ridge at sunset",
    },
    {
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%237dd3fc' d='M0 0h16v9H0'/><path fill='%23166534' d='m0 9 5-5 4 3 3-3 4 5'/></svg>",
      alt: "A lake between two hills",
    },
  ];
</script>

<MediaGrid>
  {#each photos as photo (photo.alt)}
    <li><img src={photo.src} alt={photo.alt} width="1280" height="720" loading="lazy" /></li>
  {/each}
</MediaGrid>
