<script lang="ts">
  import { DateField, FieldRow, Stack } from "@cofob/design-system-svelte";
</script>

<Stack>
  <FieldRow label="Trip" hint="First and last day.">
    <DateField aria-label="First day" value="2026-08-01" />
    <DateField aria-label="Last day" value="2026-08-09" />
  </FieldRow>
  <FieldRow label="Stay" error="The last day is before the first day.">
    <DateField aria-label="Arrival" value="2026-08-04" aria-invalid />
    <DateField aria-label="Departure" value="2026-08-02" aria-invalid />
  </FieldRow>
</Stack>
