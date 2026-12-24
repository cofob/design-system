<script lang="ts">
  import { Button, ChatThread, Stack, Text, type ChatMessage } from "@cofob/design-system-svelte";

  const messages: ChatMessage[] = [
    { id: "1", author: "Mira", text: "The meeting is at ten." },
    { id: "2", author: "Jonas", text: "I will be there.", own: true },
  ];

  let answered = $state<ChatMessage>();
</script>

{#snippet actions(message: ChatMessage)}
  <Button
    size="sm"
    variant="ghost"
    aria-label={`Answer ${message.author}`}
    onclick={() => (answered = message)}
  >
    Answer
  </Button>
{/snippet}

<Stack gap="sm">
  <ChatThread label="Team" {messages} {actions} />
  <Text role="status">{answered ? `Answer to: ${answered.text}` : ""}</Text>
</Stack>
