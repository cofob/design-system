<script lang="ts">
  import { AttachmentList, MessageComposer } from "@cofob/design-system-svelte";

  let files = $state([{ id: "1", name: "Route.pdf", size: 48_200 }]);
</script>

{#snippet header()}
  <AttachmentList items={files} onRemove={(id) => (files = files.filter((file) => file.id !== id))} />
{/snippet}

<MessageComposer
  label="Message with files"
  allowEmpty={files.length > 0}
  header={files.length > 0 ? header : undefined}
  onFiles={(added) => {
    files = [...files, ...added.map(({ name, size }) => ({ id: crypto.randomUUID(), name, size }))];
  }}
  onSend={() => {
    files = [];
  }}
/>
