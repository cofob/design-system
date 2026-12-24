<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";
</script>

<RichTextEditor
  id="article"
  name="article"
  label="Article"
  headingLevels={[2, 3]}
  toolbar={[["heading"], ["bold", "italic", "link"], ["bullet-list", "ordered-list"], ["undo", "redo"]]}
/>
