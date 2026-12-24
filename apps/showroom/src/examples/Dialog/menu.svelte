<script lang="ts">
  import { Dialog, DropdownMenu, Text } from "@cofob/design-system-svelte";

  const actions = [
    { id: "copy", label: "Copy link" },
    { id: "details", label: "Show details" },
  ];
  let open = $state(false);
</script>

<DropdownMenu label="File actions" items={actions} onSelect={(item) => (open = item.id === "details")} />
<Dialog bind:open title="File details">
  <Text>report.pdf, 1.2 MB</Text>
</Dialog>
