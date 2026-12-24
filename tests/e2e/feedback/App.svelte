<script lang="ts">
  import { Dialog, ToastProvider, toast } from "@cofob/design-system-svelte";
  import { countUndo, messages, openForeign, report, startTask } from "./task";

  const notify = () =>
    toast({ title: "Note archived", duration: 0, action: { label: "Undo", onClick: countUndo } });
</script>

<ToastProvider>
  <button type="button" onclick={() => report(toast.promise(startTask(), messages))}>Save</button>
  <button type="button" onclick={notify}>Notify</button>
  <button type="button" onclick={openForeign}>Open Foreign</button>
  <Dialog title="Settings" closeLabel="Close Settings">
    {#snippet trigger({ open })}<button type="button" onclick={open}>Open Settings</button>{/snippet}
    <button type="button" onclick={notify}>Notify here</button>
    <Dialog title="Confirm" closeLabel="Close Confirm">
      {#snippet trigger({ open })}<button type="button" onclick={open}>Open Confirm</button>{/snippet}
    </Dialog>
  </Dialog>
</ToastProvider>
