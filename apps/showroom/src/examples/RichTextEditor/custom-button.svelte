<script lang="ts">
  import type { RichTextEditorToolbarButton } from "@cofob/design-system-editor";
  import { RichTextEditor } from "@cofob/design-system-editor/svelte";
  import "@cofob/design-system-editor/styles.css";

  const insertDate: RichTextEditorToolbarButton = {
    id: "insert-date",
    label: "Insert date",
    icon: [
      ["rect", { x: 3, y: 4, width: 18, height: 18, rx: 2 }],
      ["path", { d: "M8 2v4M16 2v4M3 10h18" }],
    ],
    shortcut: "mod+shift+d",
    run: (editor) => editor.insert(new Date().toISOString().slice(0, 10)),
    isEnabled: (editor) => !editor.isActive("code-block"),
  };
</script>

<RichTextEditor
  id="journal"
  name="journal"
  label="Journal"
  toolbar={[["bold", "italic", "code-block"], [insertDate]]}
/>
