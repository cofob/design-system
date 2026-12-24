<script lang="ts">
  import { NumberField } from "@cofob/design-system-svelte";
</script>

<NumberField
  label="Column width"
  description="Type 960/7 and press Enter."
  name="column-width"
  unit="px"
  calculate
  maximumFractionDigits={2}
  min={0}
  defaultValue={320}
/>
