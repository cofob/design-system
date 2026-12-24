<script lang="ts">
  import { Button, ToastProvider, toast } from "@cofob/design-system-svelte";

  const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

  async function upload() {
    const id = toast({ title: "Uploading photos", description: "0 of 3", pending: true });
    for (const count of [1, 2, 3]) {
      await wait(600);
      toast.update(id, { description: `${count} of 3` });
    }
    toast.update(id, {
      title: "Photos uploaded",
      description: undefined,
      tone: "success",
      pending: false,
    });
  }
</script>

<ToastProvider>
  <Button onclick={upload}>Upload photos</Button>
</ToastProvider>
