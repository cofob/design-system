<script lang="ts">
  import { Paperclip } from "@lucide/svelte";
  import { IconButton, Inline, MessageComposer, Stack, Tag } from "@cofob/design-system-svelte";

  let files = $state<string[]>([]);
  let input = $state<HTMLTextAreaElement>();

  function attach() {
    files.push(`photo-${files.length + 1}.jpg`);
    input?.focus();
  }
</script>

<Stack gap="sm">
  <Inline gap="sm">
    {#each files as file (file)}<Tag>{file}</Tag>{/each}
  </Inline>
  <MessageComposer
    label="Message with files"
    allowEmpty={files.length > 0}
    bind:input
    onSend={() => {
      files = [];
    }}
  >
    {#snippet actions()}
      <IconButton label="Attach a photo" variant="ghost" onclick={attach}><Paperclip /></IconButton>
    {/snippet}
  </MessageComposer>
</Stack>
