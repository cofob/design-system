<script lang="ts">
  import { MediaGrid } from "@cofob/design-system-svelte";

  const colors = ["Orange", "Green", "Blue", "Purple", "Red"];
  const photos = ["fdba74", "86efac", "7dd3fc", "d8b4fe", "fca5a5"].map((color, index) => ({
    src: `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%23${color}' d='M0 0h16v9H0'/></svg>`,
    alt: colors[index]!,
  }));
</script>

<MediaGrid variant="tiles">
  {#each photos as photo (photo.alt)}
    <li><img src={photo.src} alt={photo.alt} width="1280" height="720" /></li>
  {/each}
</MediaGrid>
