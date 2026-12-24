<script lang="ts">
  import { Button, ConfirmDialog, Stack, Text } from "@cofob/design-system-svelte";

  let open = $state(false);
  let archived = $state(false);
</script>

<Stack gap="sm" align="center">
  <Text>{archived ? "Archived" : "Active"}</Text>
  <Button variant="secondary" onclick={() => (open = true)}>Archive</Button>
  <ConfirmDialog
    {open}
    onOpenChange={(next) => (open = next)}
    title="Archive this note?"
    confirmLabel="Archive"
    onConfirm={() => (archived = true)}
  />
</Stack>
