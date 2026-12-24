<script lang="ts">
  import { Listbox, Stack, Text } from "@cofob/design-system-svelte";

  let value = $state<readonly string[]>(["mira"]);
</script>

<Stack gap="sm">
  <Listbox
    label="Reviewers"
    multiple
    {value}
    onValueChange={(next) => (value = next)}
    items={[
      { id: "mira", label: "Mira" },
      { id: "noor", label: "Noor" },
      { id: "sam", label: "Sam", disabled: true },
      { id: "tariq", label: "Tariq" },
    ]}
  />
  <Text>Selected: {value.join(", ") || "none"}</Text>
</Stack>
