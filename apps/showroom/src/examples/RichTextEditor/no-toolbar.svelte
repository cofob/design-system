<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";
</script>

<RichTextEditor
  id="message"
  name="message"
  label="Message"
  description="Markdown and keyboard shortcuts work."
  toolbar={false}
/>
