<script lang="ts">
  import { AsciinemaPlayer } from "@cofob/design-system-asciinema-player/svelte";
  import {
    AudioPlayer,
    Figure,
    FormatBytes,
    Lightbox,
    Link,
    Text,
    VideoPlayer,
  } from "@cofob/design-system-svelte";
  import { paths, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";

  let { id }: { id: string } = $props();

  const file = $derived(workspace.file(id));
</script>

{#snippet caption()}
  {#if file}<Link href={url(paths.file(file.id))}>{file.name}</Link>, <FormatBytes value={file.size} />{/if}
{/snippet}

{#if file}
  <Figure class="attachment" {caption}>
    {#if file.src && file.kind === "image"}
      <Lightbox label={file.name}>
        <a href={file.src}><img src={file.src} alt={file.name} loading="lazy" /></a>
      </Lightbox>
    {:else if file.src && file.kind === "video"}
      <VideoPlayer src={file.src} label={file.name} />
    {:else if file.src && file.kind === "audio"}
      <AudioPlayer src={file.src} aria-label={file.name} />
    {:else if file.src}
      <AsciinemaPlayer source={file.src} label={file.name} options={{ poster: "npt:0:05", rows: 12 }} />
    {/if}
  </Figure>
{:else}
  <Text size="sm" tone="muted">The file is deleted.</Text>
{/if}
