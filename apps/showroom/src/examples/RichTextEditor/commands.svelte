<script lang="ts">
  import type { RichTextEditorController } from "@cofob/design-system-editor";
  import { Button, Inline, Stack } from "@cofob/design-system-svelte";
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";

  let editor = $state.raw<RichTextEditorController>();

  function insertTemplate() {
    editor?.insert("## Steps\n\nOpen the page.\n\n## Result\n\nThe page is empty.");
    editor?.focus("end");
  }

  function clear() {
    editor?.setValue("");
    editor?.focus();
  }
</script>

<Stack>
  <RichTextEditor id="issue" name="issue" label="Issue" bind:editor />
  <Inline>
    <Button variant="secondary" onclick={insertTemplate}>Insert template</Button>
    <Button variant="secondary" onclick={clear}>Clear</Button>
  </Inline>
</Stack>
