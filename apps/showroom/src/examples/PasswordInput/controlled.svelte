<script lang="ts">
  import { PasswordInput, Stack, Text } from "@cofob/design-system-svelte";

  let value = $state("");
</script>

<Stack gap="sm">
  <PasswordInput
    label="Passphrase"
    name="passphrase"
    autocomplete="new-password"
    {value}
    onValueChange={(next) => (value = next)}
  />
  <Text>{value.length < 12 ? "Too short" : "Long enough"}</Text>
</Stack>
