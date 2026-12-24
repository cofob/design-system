import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorHeightExample() {
  return <RichTextEditor id="log" name="log" label="Change log" minHeight="5rem" maxHeight="12rem" />;
}
