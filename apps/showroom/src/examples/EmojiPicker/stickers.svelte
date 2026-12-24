<script lang="ts">
  import { EmojiPicker, Link } from "@cofob/design-system-svelte";
</script>

{#snippet source()}<Link href="#sticker-source">Source</Link>{/snippet}
{#snippet heart()}<img
    src="https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp"
    alt=""
    width="100"
    height="100"
  />{/snippet}

<EmojiPicker
  groups={[
    {
      id: "hearts",
      label: "Hearts",
      detail: source,
      items: [{ id: "heart", label: "Red heart", icon: heart }],
    },
  ]}
  size="lg"
  searchLabel="Search stickers"
  emptyLabel="No stickers found"
/>
