<script lang="ts">
  import { Smile } from "@lucide/svelte";
  import { IconButton, MessageComposer } from "@cofob/design-system-svelte";

  let draft = $state("");
</script>

<MessageComposer label="Comment" bind:value={draft} onSend={() => {}}>
  {#snippet actions()}
    <IconButton label="Add a smile" variant="ghost" onclick={() => (draft += "🙂")}><Smile /></IconButton>
  {/snippet}
</MessageComposer>
