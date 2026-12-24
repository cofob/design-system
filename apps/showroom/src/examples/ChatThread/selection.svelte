<script lang="ts">
  import { ChatThread, Stack, Text } from "@cofob/design-system-svelte";

  const messages = [
    { id: "1", author: "Ada", text: "The door code is 4711." },
    { id: "2", author: "Jonas", text: "Thank you.", own: true },
  ];

  let selected = $state(["1"]);
</script>

<Stack gap="sm">
  <ChatThread label="House" {messages} {selected} onSelectedChange={(next) => (selected = next)} />
  <Text role="status">{selected.length} selected</Text>
</Stack>
