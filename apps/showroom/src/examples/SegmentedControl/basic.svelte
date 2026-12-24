<script lang="ts">
  import { SegmentedControl } from "@cofob/design-system-svelte";

  const views = [
    { value: "list", label: "List" },
    { value: "board", label: "Board" },
    { value: "calendar", label: "Calendar" },
  ];
</script>

<SegmentedControl label="View" options={views} defaultValue="list" />
