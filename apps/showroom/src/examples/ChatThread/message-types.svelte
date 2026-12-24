<script lang="ts">
  import { ChatThread, type ChatMessage } from "@cofob/design-system-svelte";

  const messages: ChatMessage[] = [
    { id: "joined", author: "Ada", text: "Ada joined the group", variant: "event" },
    { id: "photo", author: "Ada", body: photo, variant: "plain" },
    {
      id: "plan",
      author: "Jonas",
      text: "We start at eleven.",
      own: true,
      edited: true,
      status: "read",
      dateTime: "2026-07-19T09:41:00Z",
    },
  ];
</script>

{#snippet photo()}<img
    src="https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp"
    alt="Red heart"
    width="100"
    height="100"
  />{/snippet}

<ChatThread label="Walk" {messages} />
