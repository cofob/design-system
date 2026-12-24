<script lang="ts">
  import { Button, Stack, Text, useConfirm } from "@cofob/design-system-svelte";

  const confirm = useConfirm();
  let status = $state("Draft saved");

  async function discard() {
    const ok = await confirm({
      title: "Discard the draft?",
      tone: "danger",
      confirmLabel: "Discard",
    });
    if (ok) status = "Draft discarded";
  }
</script>

<Stack gap="sm" align="center">
  <Text>{status}</Text>
  <Button variant="secondary" onclick={discard}>Discard draft</Button>
</Stack>
