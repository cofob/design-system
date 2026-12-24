<script lang="ts">
  import { DateField } from "@cofob/design-system-svelte";
</script>

<DateField
  label="Date of birth"
  name="birthday"
  defaultValue="2030-01-01"
  autocomplete="bday"
  error="Enter a date in the past."
/>
