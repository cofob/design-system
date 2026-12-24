<script lang="ts">
  import { NumberField, Stack, Text } from "@cofob/design-system-svelte";

  let nights = $state<number | null>(3);
</script>

<Stack gap="sm">
  <NumberField
    label="Nights"
    name="nights"
    min={1}
    value={nights}
    onValueChange={(value) => (nights = value)}
  />
  <Text>Total: €{(nights ?? 0) * 80}</Text>
</Stack>
