<script lang="ts">
  import { Stack, Tabs, Text } from "@cofob/design-system-svelte";

  const periods = [
    { id: "day", label: "Day", content: "120 visits." },
    { id: "week", label: "Week", content: "940 visits." },
  ];
  let period = $state("day");
</script>

<Stack>
  <Tabs label="Visits" tabs={periods} value={period} onValueChange={(value) => (period = value)} />
  <Text>Selected: {period}</Text>
</Stack>
