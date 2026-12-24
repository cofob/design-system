<script lang="ts">
  import { CheckboxGroup, Stack, Text } from "@cofob/design-system-svelte";

  const columns = [
    { value: "author", label: "Author" },
    { value: "date", label: "Date" },
    { value: "size", label: "Size" },
  ];

  let visible = $state(["author", "date"]);
</script>

<Stack gap="sm">
  <CheckboxGroup
    name="columns"
    label="Columns"
    options={columns}
    value={visible}
    onValueChange={(value) => (visible = value)}
  />
  <Text>Visible: {visible.join(", ") || "none"}</Text>
</Stack>
