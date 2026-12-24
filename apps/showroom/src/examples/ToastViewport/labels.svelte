<script lang="ts">
  import { Button, ToastProvider, ToastViewport, toast } from "@cofob/design-system-svelte";
</script>

<ToastProvider viewport={false}>
  <Button
    variant="secondary"
    onclick={() => toast({ title: "Connection lost", tone: "danger", duration: 0 })}
  >
    Check connection
  </Button>
  <ToastViewport position="top-right" label="Connection messages" closeLabel="Close message" />
</ToastProvider>
