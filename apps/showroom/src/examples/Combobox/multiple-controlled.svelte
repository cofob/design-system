<script lang="ts">
  import { Combobox, Stack, Text } from "@cofob/design-system-svelte";

  const reviewers = [
    { value: "ada", label: "Ada" },
    { value: "grace", label: "Grace" },
    { value: "linus", label: "Linus" },
  ];

  let selected = $state(["ada"]);
</script>

<Stack gap="sm">
  <Combobox label="Reviewers" options={reviewers} bind:value={selected} multiple />
  <Text>Selected: {selected.length}</Text>
</Stack>
