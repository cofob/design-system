<script lang="ts">
  import { IconButton, Tooltip } from "@cofob/design-system-svelte";
  import { Archive } from "@lucide/svelte";
</script>

<Tooltip content="Archived notes stay searchable">
  <IconButton label="Archive note"><Archive aria-hidden="true" /></IconButton>
</Tooltip>
