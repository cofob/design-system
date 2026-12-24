import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorToolbarExample() {
  return (
    <RichTextEditor
      id="article"
      name="article"
      label="Article"
      headingLevels={[2, 3]}
      toolbar={[["heading"], ["bold", "italic", "link"], ["bullet-list", "ordered-list"], ["undo", "redo"]]}
    />
  );
}
