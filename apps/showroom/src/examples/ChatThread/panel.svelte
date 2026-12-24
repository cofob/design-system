<script lang="ts">
  import { ChatThread, MessageComposer, Panel, type ChatMessage } from "@cofob/design-system-svelte";

  let messages = $state<ChatMessage[]>([
    { id: "1", author: "Mira", text: "The tests run." },
    { id: "2", author: "Mira", text: "Two tests fail." },
    { id: "3", author: "Jonas", text: "The port is in use.", own: true },
    { id: "4", author: "Mira", text: "All tests pass." },
  ]);

  function send(text: string) {
    messages.push({ id: String(messages.length + 1), author: "Jonas", text, own: true });
  }
</script>

{#snippet footer()}<MessageComposer label="Message to tests" onSend={send} />{/snippet}

<div style="block-size: 20rem">
  <Panel title="Tests" padding="none" scrollable={false} {footer}>
    <ChatThread label="Messages in tests" {messages} fullHeight />
  </Panel>
</div>
