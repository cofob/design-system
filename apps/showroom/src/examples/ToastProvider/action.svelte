<script lang="ts">
  import { Button, Stack, Text, ToastProvider, toast } from "@cofob/design-system-svelte";

  let archived = $state(false);

  function archive() {
    archived = true;
    toast("Note archived", { actionLabel: "Undo", onAction: () => (archived = false) });
  }
</script>

<ToastProvider>
  <Stack gap="sm" align="center">
    <Text>{archived ? "Archived" : "Active"}</Text>
    <Button onclick={archive}>Archive note</Button>
  </Stack>
</ToastProvider>
