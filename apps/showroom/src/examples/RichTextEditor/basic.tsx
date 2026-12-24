import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorBasicExample() {
  return <RichTextEditor id="note" name="note" label="Note" placeholder="Write a note" />;
}
