<script lang="ts">
  import { Button, Inline, ToastProvider, toast } from "@cofob/design-system-svelte";
</script>

<!-- A duration of 0 keeps the toast until the user closes it. -->
<ToastProvider>
  <Inline gap="sm">
    <Button onclick={() => toast({ title: "Link copied", duration: 2000 })}>Copy link</Button>
    <Button variant="secondary" onclick={() => toast({ title: "Offline", duration: 0 })}>Go offline</Button>
  </Inline>
</ToastProvider>
