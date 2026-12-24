<script lang="ts">
  import { DateField } from "@cofob/design-system-svelte";
</script>

<DateField
  label="Delivery date"
  name="delivery"
  min="2026-08-03"
  max="2026-08-28"
  defaultValue="2026-08-10"
  description="From 3 to 28 August 2026."
  required
/>
