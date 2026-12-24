import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorCommentExample() {
  return (
    <RichTextEditor
      id="comment"
      name="comment"
      label="Comment"
      size="sm"
      maxLength={280}
      formats={["bold", "italic", "code", "link", "bullet-list", "quote"]}
      pasteMarkdown={false}
    />
  );
}
