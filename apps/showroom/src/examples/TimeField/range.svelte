<script lang="ts">
  import { TimeField } from "@cofob/design-system-svelte";
</script>

<TimeField
  label="Appointment"
  name="appointment"
  min="09:00"
  max="17:00"
  step={900}
  defaultValue="09:30"
  description="From 9:00 to 17:00, every 15 minutes."
/>
