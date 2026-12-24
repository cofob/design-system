<script lang="ts">
  import {
    ChatThread,
    LinkPreview,
    MessageQuote,
    Reactions,
    type ChatMessage,
  } from "@cofob/design-system-svelte";

  const messages: ChatMessage[] = [
    { id: "route", author: "Ada", body: route, dateTime: "2026-07-19T09:41:00Z" },
    { id: "answer", author: "Jonas", body: answer, own: true, dateTime: "2026-07-19T09:42:00Z" },
  ];
</script>

{#snippet route()}
  <p>Here is the route.</p>
  <LinkPreview
    href="#walks"
    title="Ten short walks"
    description="Routes that start at a station."
    site="walks.example"
  />
  <Reactions items={[{ id: "thumbs-up", label: "Thumbs up", icon: "👍", count: 3 }]} />
{/snippet}

{#snippet answer()}
  <MessageQuote author="Ada">Here is the route.</MessageQuote>
  <p>Thank you!</p>
{/snippet}

<ChatThread label="Route" {messages} />
