<script lang="ts">
  import { Button, Calendar, Stack, Text } from "@cofob/design-system-svelte";

  const today = "2026-07-14";
  let value = $state(today);
  let month = $state("2026-07");
</script>

<Stack>
  <Calendar
    {value}
    onValueChange={(next) => (value = next)}
    {month}
    onMonthChange={(next) => (month = next)}
  />
  <Text>Day {value}, month {month}</Text>
  <Button
    onclick={() => {
      value = today;
      month = "2026-07";
    }}
  >
    Show 14 July
  </Button>
</Stack>
