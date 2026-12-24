<script lang="ts">
  import { ChatThread, type ChatMessage } from "@cofob/design-system-svelte";

  let messages = $state<ChatMessage[]>([
    { id: "1", author: "Jonas", text: "I am on the train.", timestamp: "09:41", own: true, status: "sent" },
    { id: "2", author: "Jonas", text: "I will be late.", timestamp: "09:44", own: true, status: "failed" },
  ]);

  function setStatus(id: string, status: ChatMessage["status"]) {
    messages = messages.map((item) => (item.id === id ? { ...item, status } : item));
  }

  function retry({ id }: ChatMessage) {
    setStatus(id, "sending");
    setTimeout(() => setStatus(id, "sent"), 1000);
  }
</script>

<ChatThread label="Travel" {messages} onRetry={retry} />
