<script lang="ts">
  import type { RichTextEditorController } from "@cofob/design-system-editor";
  import { CodeBlock, Stack } from "@cofob/design-system-svelte";
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";

  let editor = $state.raw<RichTextEditorController>();
  let html = $state("");
</script>

<Stack>
  <RichTextEditor
    id="answer"
    name="answer"
    label="Answer"
    defaultValue="Use the **latest** version."
    bind:editor
    onReady={(controller) => (html = controller.getHTML())}
    onValueChange={() => (html = editor?.getHTML() ?? "")}
  />
  <CodeBlock language="html" copyable={false} code={html} />
</Stack>
