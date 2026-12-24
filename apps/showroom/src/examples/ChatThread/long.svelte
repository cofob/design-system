<script lang="ts">
  import { ChatThread, type ChatMessage } from "@cofob/design-system-svelte";

  const all: ChatMessage[] = Array.from({ length: 2000 }, (_, index) => ({
    id: String(index + 1),
    author: index % 5 === 0 ? "Jonas" : "Ada",
    own: index % 5 === 0,
    text: `Message ${index + 1}`,
  }));

  let start = $state(all.length - 80);
</script>

<ChatThread
  label="Project"
  messages={all.slice(start, start + 80)}
  scrollable
  focusableMessages
  onLoadOlder={start > 0 ? () => (start = Math.max(0, start - 40)) : undefined}
  onLoadNewer={start < all.length - 80 ? () => (start += 40) : undefined}
  onJumpToEnd={() => (start = all.length - 80)}
  style="max-block-size: 20rem"
/>
