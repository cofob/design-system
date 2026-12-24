<script lang="ts">
  import { List } from "@cofob/design-system-svelte";

  const storage = [
    { id: "photos", title: "Photos", description: "1,204 files", trailing: "18 GB" },
    { id: "documents", title: "Documents", description: "86 files", trailing: "420 MB" },
  ];
</script>

<List items={storage} />
