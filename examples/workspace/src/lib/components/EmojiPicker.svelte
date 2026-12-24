<script lang="ts">
  import {
    Button,
    Grid,
    IconButton,
    InlineEmoji,
    Link,
    Popover,
    Stack,
    Text,
  } from "@cofob/design-system-svelte";
  import { Smile } from "@lucide/svelte";
  import { emojiImage, emojiNames } from "$lib/data/emoji";
  import { stickers, stickerSource } from "$lib/data/stickers";

  let { onEmoji, onSticker }: { onEmoji: (text: string) => void; onSticker: (id: string) => void } = $props();

  let open = $state(false);

  const emoji = [
    ["👍", "Thumbs up"],
    ["🙂", "Smile"],
    ["😄", "Laugh"],
    ["🎉", "Party"],
    ["❤️", "Heart"],
    ["👀", "Eyes"],
    ["🔧", "Wrench"],
  ];

  function choose(action: () => void) {
    open = false;
    action();
  }
</script>

<Popover bind:open placement="top" aria-label="Emoji and stickers">
  {#snippet trigger({ toggle, expanded, controls })}
    <IconButton
      label="Emoji and stickers"
      variant="ghost"
      aria-controls={controls}
      aria-expanded={expanded}
      onclick={toggle}
    >
      <Smile aria-hidden="true" />
    </IconButton>
  {/snippet}
  <Stack gap="sm">
    <Grid columns={6} minColumnWidth="2rem" gap="xs">
      {#each emoji as [character, label] (character)}
        <IconButton {label} variant="ghost" size="sm" onclick={() => choose(() => onEmoji(character))}
          >{character}</IconButton
        >
      {/each}
      {#each emojiNames as name (name)}
        <IconButton label={name} variant="ghost" size="sm" onclick={() => choose(() => onEmoji(`:${name}:`))}
          ><InlineEmoji image={emojiImage(name)} alt="" /></IconButton
        >
      {/each}
    </Grid>
    <Grid columns={3} minColumnWidth="3rem" gap="xs">
      {#each stickers as sticker (sticker.id)}
        <Button variant="ghost" onclick={() => choose(() => onSticker(sticker.id))}>
          <sticker.component style="inline-size: 4rem; block-size: auto" alt={sticker.alt} />
        </Button>
      {/each}
    </Grid>
    <Text size="sm" tone="muted">Stickers: <Link href={stickerSource}>PhilippSilverFoxPack</Link></Text>
  </Stack>
</Popover>
