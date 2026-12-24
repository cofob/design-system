<script lang="ts">
  import { ChatThread } from "@cofob/design-system-svelte";

  const messages = [{ id: "1", author: "Jonas", text: "When do we meet?", own: true }];
</script>

<ChatThread label="Meeting" {messages} typing={["Mira", "Ada"]} />
