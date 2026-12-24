<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";
</script>

<RichTextEditor
  id="comment"
  name="comment"
  label="Comment"
  size="sm"
  maxlength={280}
  formats={["bold", "italic", "code", "link", "bullet-list", "quote"]}
  pasteMarkdown={false}
/>
