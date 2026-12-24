<script lang="ts">
  import { Panel, Splitter } from "@cofob/design-system-svelte";
</script>

{#snippet query()}<Panel>Query</Panel>{/snippet}
{#snippet result()}<Panel>Result</Panel>{/snippet}

<div style="block-size: 14rem">
  <Splitter
    orientation="vertical"
    panes={[
      { id: "query", label: "Query", size: "50%", content: query },
      { id: "result", content: result },
    ]}
  />
</div>
