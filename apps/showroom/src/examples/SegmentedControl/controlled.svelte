<script lang="ts">
  import { SegmentedControl, Stack, Text } from "@cofob/design-system-svelte";

  const alignments = [
    { value: "left", label: "Left" },
    { value: "center", label: "Center" },
    { value: "right", label: "Right" },
  ];

  let alignment = $state("left");
</script>

<Stack gap="sm">
  <SegmentedControl
    label="Alignment"
    options={alignments}
    value={alignment}
    onValueChange={(value) => (alignment = value)}
  />
  <Text>Alignment: {alignment}</Text>
</Stack>
