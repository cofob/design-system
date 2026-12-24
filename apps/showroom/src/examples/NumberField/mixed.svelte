<script lang="ts">
  import { NumberField, Stack, Text } from "@cofob/design-system-svelte";

  let sizes = $state([12, 16, 20]);
</script>

<Stack gap="sm">
  <NumberField
    label="Font size of 3 layers"
    name="font-size"
    min={1}
    value={sizes[0]!}
    mixed={sizes.some((size) => size !== sizes[0])}
    mixedLabel="Different sizes"
    onValueChange={(size) => {
      if (size !== null) sizes = sizes.map(() => size);
    }}
  />
  <Text>Layers: {sizes.join(", ")}</Text>
</Stack>
