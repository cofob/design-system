<script lang="ts">
  import { Tabs } from "@cofob/design-system-svelte";

  const steps = [
    "Install the packages",
    "Check the types",
    "Build the styles",
    "Build the pages",
    "Run the tests",
    "Upload the files",
    "Clear the cache",
    "Send the report",
  ];
</script>

{#snippet list()}
  <ol>
    {#each steps as step (step)}<li>{step}</li>{/each}
  </ol>
{/snippet}

<div style="block-size: 12rem">
  <Tabs
    label="Release"
    tabs={[
      { id: "steps", label: "Steps", content: list },
      { id: "result", label: "Result", content: "All steps passed." },
    ]}
    scrollable
  />
</div>
