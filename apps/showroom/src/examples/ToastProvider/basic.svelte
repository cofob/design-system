<script lang="ts">
  import { Button, ToastProvider, toast } from "@cofob/design-system-svelte";
</script>

<!-- ToastProvider renders its own ToastViewport. -->
<ToastProvider>
  <Button onclick={() => toast({ title: "Changes saved", description: "The new version is live." })}>
    Save changes
  </Button>
</ToastProvider>
