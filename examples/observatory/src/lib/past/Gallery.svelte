<script lang="ts">
  import { Figure, Grid, Lightbox, Skeleton } from "@cofob/design-system-svelte";
  import { onMount } from "svelte";
  import { createPicture, HEIGHT, pictures, WIDTH } from "./pictures";

  let urls = $state<string[]>([]);

  onMount(() => {
    let active = true;
    const created: string[] = [];
    void (async () => {
      await document.fonts.ready;
      for (const picture of pictures) {
        if (!active) return;
        created.push(await createPicture(picture));
        urls = [...created];
      }
    })();
    return () => {
      active = false;
      for (const url of created) URL.revokeObjectURL(url);
    };
  });
</script>

<Lightbox label="Pictures">
  <Grid columns={3} minColumnWidth="17rem" gap="lg">
    {#each pictures as { id, title, details }, index (id)}
      <Figure>
        {#if urls[index]}
          <a href={urls[index]}>
            <img src={urls[index]} width={WIDTH} height={HEIGHT} alt={title} />
          </a>
        {:else}
          <Skeleton width="100%" height="auto" style="aspect-ratio: 3 / 2" />
        {/if}
        {#snippet caption()}<strong>{title}.</strong> {details}{/snippet}
      </Figure>
    {/each}
  </Grid>
</Lightbox>

<style>
  img,
  a {
    display: block;
  }

  img {
    inline-size: 100%;
    block-size: auto;
    border-radius: var(--cf-radius-md);
  }

  strong {
    color: var(--cf-color-text-strong);
    font-weight: var(--cf-font-weight-semibold);
  }
</style>
