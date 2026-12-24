<script lang="ts">
  import { CopyButton, Stack, Text } from "@cofob/design-system-svelte";

  let copyState = $state("idle");
</script>

<Stack gap="sm">
  <CopyButton value="K7QM-42PX" copyResetAfter={5000} onCopyStateChange={(next) => (copyState = next)} />
  <Text>State: {copyState}</Text>
</Stack>
