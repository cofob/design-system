<script lang="ts">
  import { Button, ToastProvider, toast } from "@cofob/design-system-svelte";
</script>

<ToastProvider position="top-left">
  <Button onclick={() => toast({ title: "Page published" })}>Publish</Button>
</ToastProvider>
