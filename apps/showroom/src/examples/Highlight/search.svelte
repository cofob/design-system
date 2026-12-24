<script lang="ts">
  import { Highlight, Stack, Text, TextField } from "@cofob/design-system-svelte";

  const text = "The relay writes its log to standard output. Set a log level to get fewer lines.";
  let query = $state("log");
</script>

<Stack>
  <TextField label="Find in the text" type="search" bind:value={query} />
  <Text><Highlight {text} {query} /></Text>
</Stack>
