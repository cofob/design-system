<script lang="ts">
  import { Button, ToastProvider, ToastViewport, toast } from "@cofob/design-system-svelte";
</script>

<ToastProvider viewport={false}>
  <Button onclick={() => toast({ title: "Message sent" })}>Send</Button>
  <ToastViewport label="Messages" />
</ToastProvider>
