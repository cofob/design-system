<script lang="ts">
  import { Stack, Text, Textarea } from "@cofob/design-system-svelte";

  let text = $state("mira@example.com");
</script>

<Stack gap="sm">
  <Textarea label="Recipients" name="recipients" description="One address on each line." bind:value={text} />
  <Text>Recipients: {text.split("\n").filter(Boolean).length}</Text>
</Stack>
