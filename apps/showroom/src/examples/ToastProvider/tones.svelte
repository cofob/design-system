<script lang="ts">
  import { Button, Inline, ToastProvider, toast } from "@cofob/design-system-svelte";
</script>

<ToastProvider>
  <Inline gap="sm">
    <Button variant="secondary" onclick={() => toast({ title: "Backup finished", tone: "success" })}>
      Success
    </Button>
    <Button variant="secondary" onclick={() => toast({ title: "Storage is almost full", tone: "warning" })}>
      Warning
    </Button>
    <Button variant="secondary" onclick={() => toast({ title: "Backup failed", tone: "danger" })}>
      Danger
    </Button>
  </Inline>
</ToastProvider>
