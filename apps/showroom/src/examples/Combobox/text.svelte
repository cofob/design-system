<script lang="ts">
  import { Combobox, Stack, Text } from "@cofob/design-system-svelte";

  const fonts = [
    { value: "inter", label: "Inter" },
    { value: "manrope", label: "Manrope" },
  ];

  let text = $state("man");
</script>

<Stack gap="sm">
  <Combobox label="Font" options={fonts} inputValue={text} onInputValueChange={(value) => (text = value)} />
  <Text>Text: {text}</Text>
</Stack>
