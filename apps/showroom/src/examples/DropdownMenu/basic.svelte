<script lang="ts">
  import { DropdownMenu } from "@cofob/design-system-svelte";

  const actions = [
    { id: "edit", label: "Edit" },
    { id: "duplicate", label: "Duplicate" },
  ];
</script>

<DropdownMenu label="Note actions" items={actions} onSelect={(item) => console.log("Selected", item.id)} />
