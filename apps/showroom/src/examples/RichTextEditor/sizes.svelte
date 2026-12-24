<script lang="ts">
  import { Stack } from "@cofob/design-system-svelte";
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";
</script>

<Stack>
  <RichTextEditor
    id="small"
    label="Small"
    size="sm"
    defaultValue="Text"
    formats={["bold", "italic", "link"]}
  />
  <RichTextEditor id="medium" label="Medium" defaultValue="Text" formats={["bold", "italic", "link"]} />
  <RichTextEditor
    id="large"
    label="Large"
    size="lg"
    defaultValue="Text"
    formats={["bold", "italic", "link"]}
  />
</Stack>
