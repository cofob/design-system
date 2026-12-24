<script lang="ts">
  import { Button, Dialog, FileUpload, toast, type FileUploadState } from "@cofob/design-system-svelte";
  import { SvelteMap } from "svelte/reactivity";
  import { upload } from "$lib/simulation.svelte";
  import { storeFile } from "$lib/uploads";

  const MAX_SIZE = 20_000_000;

  let { onClose }: { onClose: () => void } = $props();

  let files = $state<File[]>([]);
  const states = new SvelteMap<File, FileUploadState>();

  const done = $derived(files.length > 0 && files.every((file) => states.get(file)?.progress === 100));

  async function start(file: File) {
    states.set(file, { progress: 0 });
    try {
      await upload((progress) => states.set(file, { progress: Math.min(progress, 99) }));
      // The user can remove the file while it uploads.
      if (!files.includes(file)) return;
      await storeFile(file);
      states.set(file, { progress: 100 });
    } catch {
      states.set(file, { error: "There is no connection." });
    }
  }

  function change(next: readonly File[]) {
    for (const file of next) if (!states.has(file)) void start(file);
  }

  function finish() {
    if (done) toast(files.length === 1 ? "1 file added." : `${files.length} files added.`);
    onClose();
  }
</script>

{#snippet footer()}<Button onclick={finish}>{done ? "Done" : "Close"}</Button>{/snippet}

<Dialog defaultOpen title="Upload files" onOpenChange={(open) => !open && onClose()} {footer}>
  <FileUpload
    label="Files"
    hint="20 MB or less for each file"
    maxSize={MAX_SIZE}
    multiple
    thumbnails
    bind:files
    onFilesChange={change}
    getFileState={(file) => states.get(file)}
    onRetry={(file) => void start(file)}
  />
</Dialog>
