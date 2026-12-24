<script lang="ts">
  import { DropdownMenu, Inline } from "@cofob/design-system-svelte";

  const views = [
    { id: "list", label: "List" },
    { id: "board", label: "Board" },
  ];
</script>

<Inline gap="sm">
  <DropdownMenu label="Small" items={views} size="sm" />
  <DropdownMenu label="Medium" items={views} size="md" />
  <DropdownMenu label="Large" items={views} size="lg" />
</Inline>
