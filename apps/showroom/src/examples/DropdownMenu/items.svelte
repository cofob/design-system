<script lang="ts">
  import { DropdownMenu } from "@cofob/design-system-svelte";

  const actions = [
    { id: "history", label: "View history", href: "/projects/42/history/" },
    { id: "restore", label: "Restore", disabled: true },
    { id: "delete", label: "Delete", destructive: true },
  ];
</script>

<DropdownMenu label="Project actions" items={actions} />
