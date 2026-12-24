<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";

  // Replace this function with a request that returns the URL of the stored image.
  async function uploadImage(file: File) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { src: URL.createObjectURL(file), alt: file.name };
  }
</script>

<RichTextEditor
  id="post"
  name="post"
  label="Post"
  description="Paste, drop, or select an image."
  onImageUpload={uploadImage}
/>
