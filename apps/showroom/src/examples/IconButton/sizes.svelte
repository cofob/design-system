<script lang="ts">
  import { IconButton, Inline } from "@cofob/design-system-svelte";
  import { Plus } from "@lucide/svelte";
</script>

<Inline gap="sm">
  <IconButton size="xs" label="Extra small"><Plus aria-hidden="true" /></IconButton>
  <IconButton size="sm" label="Small"><Plus aria-hidden="true" /></IconButton>
  <IconButton size="md" label="Medium"><Plus aria-hidden="true" /></IconButton>
  <IconButton size="lg" label="Large"><Plus aria-hidden="true" /></IconButton>
</Inline>
