<script lang="ts">
  import { NumberField, Stack } from "@cofob/design-system-svelte";
</script>

<Stack>
  <NumberField label="Copies" name="copies" error="Enter the number of copies." />
  <NumberField label="Seats" name="seats" defaultValue={5} disabled />
</Stack>
