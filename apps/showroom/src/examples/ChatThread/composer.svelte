<script lang="ts">
  import { ChatThread, MessageComposer, Stack, type ChatMessage } from "@cofob/design-system-svelte";

  let messages = $state<ChatMessage[]>([
    { id: "1", author: "Mira", text: "Hello. What is the order number?" },
  ]);
  let typing = $state<string[]>([]);

  function add(message: Omit<ChatMessage, "id">) {
    messages.push({ ...message, id: String(messages.length + 1) });
  }

  function send(text: string) {
    add({ author: "Jonas", text, own: true });
    typing = ["Mira"];
    setTimeout(() => {
      typing = [];
      add({ author: "Mira", text: "Thank you. I will check it." });
    }, 1500);
  }
</script>

<Stack gap="sm">
  <ChatThread label="Support" {messages} {typing} scrollable />
  <MessageComposer label="Message to support" onSend={send} />
</Stack>
