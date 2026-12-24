<script lang="ts">
  import { ChatThread } from "@cofob/design-system-svelte";

  const messages = Array.from({ length: 12 }, (_, index) => ({
    id: String(index + 1),
    author: index % 3 === 0 ? "Noor" : "Ada",
    text: `Message ${index + 1}`,
  }));
</script>

<ChatThread
  label="Garden"
  {messages}
  unreadFrom="6"
  scrollable
  onJumpToEnd={() => undefined}
  style="max-block-size: 16rem"
/>
