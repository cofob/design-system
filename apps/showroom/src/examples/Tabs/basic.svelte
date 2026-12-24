<script lang="ts">
  import { Tabs } from "@cofob/design-system-svelte";

  const tabs = [
    { id: "summary", label: "Summary", content: "The build took 42 seconds." },
    { id: "logs", label: "Logs", content: "No warnings in the last build." },
    { id: "artifacts", label: "Artifacts", content: "One archive, 3.1 MB." },
  ];
</script>

<Tabs label="Build report" {tabs} />
