<script lang="ts">
  import { AttachmentList, type Attachment } from "@cofob/design-system-svelte";

  let items = $state.raw<Attachment[]>([
    { id: "1", name: "Plan.zip", progress: 40 },
    { id: "2", name: "Minutes.docx", error: "There is no connection." },
  ]);
</script>

<AttachmentList
  label="Files to send"
  {items}
  onRemove={(id) => (items = items.filter((item) => item.id !== id))}
  onRetry={(id) => {
    items = items.map((item) => (item.id === id ? { id, name: item.name, progress: 0 } : item));
  }}
  labels={{ remove: (name) => `Do not send ${name}`, retry: (name) => `Upload ${name} again` }}
/>
