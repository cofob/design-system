<script lang="ts">
  import { Stack, Text, TimeField } from "@cofob/design-system-svelte";

  let time = $state("18:00");
</script>

<Stack gap="sm">
  <TimeField label="Reminder" name="reminder" value={time} onValueChange={(value) => (time = value)} />
  <Text>{time ? `Every day at ${time}` : "No reminder"}</Text>
</Stack>
