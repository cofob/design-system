<script lang="ts">
  import { Stack, Text, TextField } from "@cofob/design-system-svelte";

  let slug = $state("field-notes");
</script>

<Stack gap="sm">
  <TextField label="Address" name="slug" bind:value={slug} />
  <Text tone="muted">example.com/{slug}</Text>
</Stack>
