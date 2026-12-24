<script lang="ts">
  import { RadioGroup, Stack, Text } from "@cofob/design-system-svelte";

  const intervals = [
    { value: "hourly", label: "Hourly" },
    { value: "daily", label: "Daily" },
  ];

  let interval = $state("daily");
</script>

<Stack gap="sm">
  <RadioGroup
    name="interval"
    label="Summary"
    options={intervals}
    value={interval}
    onValueChange={(value) => (interval = value)}
  />
  <Text>Interval: {interval}</Text>
</Stack>
