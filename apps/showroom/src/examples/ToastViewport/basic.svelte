<script lang="ts">
  import { Button, ToastProvider, ToastViewport, toast } from "@cofob/design-system-svelte";
</script>

<ToastProvider viewport={false}>
  <Button onclick={() => toast({ title: "Upload finished", tone: "success" })}>Upload</Button>
  <ToastViewport position="top-right" />
</ToastProvider>
