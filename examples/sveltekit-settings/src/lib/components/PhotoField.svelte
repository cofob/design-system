<script lang="ts">
  import { formatBytes } from "@cofob/design-system-css";
  import { Avatar, Checkbox, FileUpload, Inline, Stack, Text } from "@cofob/design-system-svelte";

  interface Props {
    name: string;
    photo?: string;
    maxSize: number;
    files: File[];
  }

  let { name, photo, maxSize, files = $bindable() }: Props = $props();

  let preview = $state<string>();
  $effect(() => {
    if (!files[0]) return;
    const url = URL.createObjectURL(files[0]);
    preview = url;
    return () => {
      preview = undefined;
      URL.revokeObjectURL(url);
    };
  });

  let remove = $state(false);
  // After a save the page has the new photo, so the choice starts again.
  $effect(() => {
    void photo;
    remove = false;
  });

  const source = $derived(preview ?? (remove ? undefined : photo));
  const status = $derived(
    preview ? "New photo, not saved yet" : source ? "Current photo" : "No photo. Your initials are shown.",
  );
</script>

<Stack gap="sm">
  <Inline>
    <Avatar size="lg" {name} alt="" loading="eager" image={source ? { src: source, alt: "" } : undefined} />
    <Text tone="muted">{status}</Text>
  </Inline>
  <FileUpload
    label="Photo"
    name="photo"
    accept="image/png,image/jpeg,image/webp"
    {maxSize}
    prompt="Choose an image or drag it here"
    hint={`PNG, JPEG, or WebP, up to ${formatBytes(maxSize)}`}
    bind:files
  />
  {#if photo && !preview}
    <Checkbox name="removePhoto" label="Remove the photo" bind:checked={remove} />
  {/if}
</Stack>
