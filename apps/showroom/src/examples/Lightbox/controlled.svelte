<script lang="ts">
  import { Button, Lightbox, MediaGrid, Stack, Text } from "@cofob/design-system-svelte";

  const photos = [
    {
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='1280' height='720' viewBox='0 0 16 9'><path fill='%23fdba74' d='M0 0h16v9H0'/><path fill='%23475569' d='m0 9 7-7 9 7'/></svg>",
      alt: "A dark ridge under an orange sky",
    },
    {
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='1280' height='720' viewBox='0 0 16 9'><path fill='%237dd3fc' d='M0 0h16v9H0'/><path fill='%23166534' d='m0 9 5-5 4 3 3-3 4 5'/></svg>",
      alt: "Green hills under a blue sky",
    },
  ];
  let index = $state<number | null>(null);
</script>

<Stack align="start">
  <Lightbox {index} onIndexChange={(next) => (index = next)}>
    <MediaGrid>
      {#each photos as photo (photo.alt)}
        <li>
          <a href={photo.src}>
            <img src={photo.src} alt={photo.alt} width="1280" height="720" loading="lazy" />
          </a>
        </li>
      {/each}
    </MediaGrid>
  </Lightbox>
  <Button variant="secondary" onclick={() => (index = 0)}>View photos</Button>
  <Text>Open image: {index === null ? "none" : index + 1}</Text>
</Stack>
