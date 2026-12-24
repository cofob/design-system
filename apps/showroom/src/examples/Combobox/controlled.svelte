<script lang="ts">
  import { Combobox, Stack, Text } from "@cofob/design-system-svelte";

  const languages = [
    { value: "en", label: "English" },
    { value: "et", label: "Estonian" },
    { value: "fi", label: "Finnish" },
  ];

  let language = $state("en");
</script>

<Stack gap="sm">
  <Combobox
    label="Language"
    options={languages}
    value={language}
    onValueChange={(value) => (language = value)}
  />
  <Text>Code: {language}</Text>
</Stack>
