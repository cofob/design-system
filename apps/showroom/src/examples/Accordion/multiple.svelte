<script lang="ts">
  import { Accordion } from "@cofob/design-system-svelte";

  const changes = [
    { id: "added", heading: "Added", content: "Search in archived notes." },
    { id: "fixed", heading: "Fixed", content: "Focus order in the editor." },
    { id: "removed", heading: "Removed", content: "The old import page." },
  ];
</script>

<Accordion items={changes} defaultValue={["added", "fixed"]} multiple />
