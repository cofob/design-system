<script lang="ts">
  import { FieldRow, IconButton, TextField } from "@cofob/design-system-svelte";
  import { RotateCcw } from "@lucide/svelte";
</script>

<FieldRow label="Seed">
  <TextField aria-label="Seed" value="4821" />
  {#snippet action()}<IconButton label="New seed" variant="ghost"><RotateCcw /></IconButton>{/snippet}
</FieldRow>
