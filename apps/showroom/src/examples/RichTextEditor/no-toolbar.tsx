import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorNoToolbarExample() {
  return (
    <RichTextEditor
      id="message"
      name="message"
      label="Message"
      hint="Markdown and keyboard shortcuts work."
      toolbar={false}
    />
  );
}
