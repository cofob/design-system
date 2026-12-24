<script lang="ts">
  import { Tabs } from "@cofob/design-system-svelte";

  const reports = [
    { id: "traffic", label: "Traffic", content: "8,400 requests." },
    { id: "errors", label: "Errors", content: "12 failed requests." },
  ];
</script>

<!-- Arrow keys move the focus. Enter or Space selects the tab. -->
<Tabs label="Reports" tabs={reports} activationMode="manual" />
