<script lang="ts">
  import { StatusBar, StatusIndicator } from "@cofob/design-system-svelte";
</script>

<StatusBar label="File">
  <StatusIndicator tone="success">Saved</StatusIndicator>
  <span>Markdown</span>
  <span>UTF-8</span>
  <span>2 spaces</span>
  {#snippet end()}<span>Line 24</span>{/snippet}
</StatusBar>
