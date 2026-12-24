<script lang="ts">
  import { Checkbox, FieldList, Stack, Text, TextField } from "@cofob/design-system-svelte";

  let variables = $state([
    { id: 1, key: "PORT", value: "8080", secret: false },
    { id: 2, key: "API_TOKEN", value: "example", secret: true },
  ]);
</script>

<Stack gap="md">
  <FieldList
    aria-label="Variables"
    columns="2fr 3fr auto"
    addLabel="Add variable"
    value={variables}
    onValueChange={(next) => (variables = next)}
    createItem={() => ({ id: Date.now(), key: "", value: "", secret: false })}
    itemLabel={(_item, index) => `Variable ${index + 1}`}
  >
    {#snippet children(variable)}
      <TextField label="Name" bind:value={variable.key} />
      <TextField label="Value" bind:value={variable.value} />
      <Checkbox label="Secret" bind:checked={variable.secret} />
    {/snippet}
  </FieldList>
  <Text>Names: {variables.map(({ key }) => key).join(", ")}</Text>
</Stack>
