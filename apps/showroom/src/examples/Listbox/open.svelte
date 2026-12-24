<script lang="ts">
  import { Listbox, Stack, Text } from "@cofob/design-system-svelte";

  let opened = $state("none");
</script>

<Stack gap="sm">
  <Listbox
    label="Reports"
    typeahead={false}
    onOpen={(id) => (opened = id)}
    items={[
      { id: "january", label: "January" },
      { id: "february", label: "February" },
    ]}
  />
  <Text>Opened: {opened}</Text>
</Stack>
