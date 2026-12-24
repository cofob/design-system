<script lang="ts">
  import { Button, ButtonGroup } from "@cofob/design-system-svelte";

  let view = $state("list");
</script>

<ButtonGroup label="View" attached>
  <Button
    variant={view === "list" ? "primary" : "secondary"}
    aria-pressed={view === "list"}
    onclick={() => (view = "list")}>List</Button
  >
  <Button
    variant={view === "board" ? "primary" : "secondary"}
    aria-pressed={view === "board"}
    onclick={() => (view = "board")}>Board</Button
  >
</ButtonGroup>
