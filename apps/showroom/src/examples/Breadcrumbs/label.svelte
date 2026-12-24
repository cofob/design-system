<script lang="ts">
  import { Breadcrumbs } from "@cofob/design-system-svelte";

  const folders = [{ label: "Files", href: "/files/" }, { label: "Photos" }];
</script>

<Breadcrumbs label="Folder path" items={folders} />
