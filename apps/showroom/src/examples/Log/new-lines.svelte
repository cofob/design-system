<script lang="ts">
  import { Button, Log, Stack } from "@cofob/design-system-svelte";

  let count = $state(12);
  const lines = $derived(
    Array.from({ length: count }, (_, index) => ({ id: index, text: `Copied file ${index + 1}` })),
  );
</script>

<Stack>
  <Log label="Copied files" {lines} style="max-block-size: 10rem" />
  <Button onclick={() => (count += 1)}>Copy a file</Button>
</Stack>
