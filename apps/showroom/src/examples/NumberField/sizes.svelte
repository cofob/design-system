<script lang="ts">
  import { NumberField, Stack } from "@cofob/design-system-svelte";
</script>

<Stack>
  <NumberField label="Small" size="sm" defaultValue={1} />
  <NumberField label="Medium" size="md" defaultValue={1} />
  <NumberField label="Large" size="lg" defaultValue={1} />
</Stack>
