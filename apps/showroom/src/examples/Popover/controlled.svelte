<script lang="ts">
  import { Button, Popover, Stack, Text } from "@cofob/design-system-svelte";

  let open = $state(false);
</script>

<Stack gap="sm" align="center">
  <Text>{open ? "Open" : "Closed"}</Text>
  <Popover {open} onOpenChange={(next) => (open = next)} label="Share">
    <Button onclick={() => (open = false)}>Copy link</Button>
  </Popover>
</Stack>
