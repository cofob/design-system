<script lang="ts">
  import { IconButton, Panel } from "@cofob/design-system-svelte";
  import { Pencil, Trash2 } from "@lucide/svelte";
</script>

<div style="block-size: 12rem">
  <Panel title="Release notes">
    {#snippet actions()}
      <IconButton label="Edit notes" size="sm" variant="ghost"><Pencil /></IconButton>
      <IconButton label="Delete notes" size="sm" variant="ghost"><Trash2 /></IconButton>
    {/snippet}
    <p>The search finds words with typing errors.</p>
    <p>The export writes one file for each project.</p>
    <p>The archive keeps deleted projects for 30 days.</p>
    <p>The settings page loads two times faster.</p>
  </Panel>
</div>
