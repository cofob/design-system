<script lang="ts">
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";
</script>

<RichTextEditor id="locked" name="locked" label="Summary" defaultValue="Locked by the **owner**." disabled />
