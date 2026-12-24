import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorDisabledExample() {
  return (
    <RichTextEditor
      id="locked"
      name="locked"
      label="Summary"
      defaultValue="Locked by the **owner**."
      disabled
    />
  );
}
