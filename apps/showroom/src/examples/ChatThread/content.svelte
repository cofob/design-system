<script lang="ts">
  import { ChatThread, Kbd } from "@cofob/design-system-svelte";
</script>

{#snippet tip()}Press <Kbd>/</Kbd> to search.{/snippet}

<ChatThread label="Tips" messages={[{ id: "1", author: "Jonas", body: tip }]} />
