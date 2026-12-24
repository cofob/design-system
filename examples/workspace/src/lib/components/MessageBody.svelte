<script lang="ts">
  import { AudioPlayer } from "@cofob/design-system-svelte";
  import { page } from "$app/state";
  import { stickers } from "$lib/data/stickers";
  import { workspace } from "$lib/store.svelte";
  import Attachment from "./Attachment.svelte";
  import RichText from "./RichText.svelte";

  let { id }: { id: string } = $props();

  const message = $derived(workspace.message(id));
  const sticker = $derived(stickers.find((item) => item.id === message?.sticker));
  const isTarget = $derived(page.url.searchParams.get("message") === id);
</script>

{#if message}
  <span class="message" data-target={isTarget || undefined}>
    {#if message.text}<RichText source={message.text} breaks />{/if}
    {#if sticker}
      <sticker.component alt={sticker.alt} class="message__sticker" />
    {/if}
    {#if message.voice}<AudioPlayer src={message.voice.src} durationHint={message.voice.seconds} />{/if}
    {#each message.files ?? [] as file (file)}<Attachment id={file} />{/each}
  </span>
{/if}
