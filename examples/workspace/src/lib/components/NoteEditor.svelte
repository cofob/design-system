<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import { Stack, Text, TagsInput, TextField } from "@cofob/design-system-svelte";
  import { onDestroy } from "svelte";
  import { workspace } from "$lib/store.svelte";
  import type { Note } from "$lib/types";
  import { readDataUrl } from "$lib/uploads";

  const SAVE_DELAY = 600;
  /** Images are a part of the note, so they must be small. */
  const IMAGE_LIMIT = 400_000;

  let { note }: { note: Note } = $props();

  // The parent makes a new editor for each note.
  // svelte-ignore state_referenced_locally
  const { id } = note;
  // svelte-ignore state_referenced_locally
  let title = $state(note.title);
  // svelte-ignore state_referenced_locally
  let tags = $state<readonly string[]>([...note.tags]);
  // svelte-ignore state_referenced_locally
  let body = $state(note.body);
  let timer = $state<ReturnType<typeof setTimeout>>();

  function changed() {
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_DELAY);
  }

  function save() {
    clearTimeout(timer);
    timer = undefined;
    workspace.updateNote(id, { title: title.trim(), tags: [...tags], body });
  }

  onDestroy(() => timer && save());

  async function uploadImage(file: File) {
    if (file.size > IMAGE_LIMIT) throw new Error("The image is larger than 400 kB");
    return { src: await readDataUrl(file), alt: file.name };
  }
</script>

<Stack gap="md">
  <TextField label="Title" bind:value={title} oninput={changed} />
  <TagsInput label="Tags" bind:value={tags} onValueChange={changed} />
  <RichTextEditor
    label="Text"
    bind:value={body}
    onValueChange={changed}
    onImageUpload={uploadImage}
    minHeight="24rem"
  />
  <Text size="sm" tone="muted" role="status">{timer ? "Saving" : "Saved in this browser"}</Text>
</Stack>
