<script lang="ts">
  import { Panel, Splitter } from "@cofob/design-system-svelte";
</script>

{#snippet notes()}<Panel>Notes</Panel>{/snippet}
{#snippet text()}<Panel>Text of the note</Panel>{/snippet}

<div style="block-size: 10rem">
  <Splitter
    panes={[
      { id: "notes", label: "Notes", size: 200, content: notes },
      { id: "text", content: text },
    ]}
  />
</div>
