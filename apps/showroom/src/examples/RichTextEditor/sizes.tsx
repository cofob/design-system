import { Stack } from "@cofob/design-system-react";
import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorSizesExample() {
  return (
    <Stack>
      <RichTextEditor
        id="small"
        label="Small"
        size="sm"
        defaultValue="Text"
        formats={["bold", "italic", "link"]}
      />
      <RichTextEditor id="medium" label="Medium" defaultValue="Text" formats={["bold", "italic", "link"]} />
      <RichTextEditor
        id="large"
        label="Large"
        size="lg"
        defaultValue="Text"
        formats={["bold", "italic", "link"]}
      />
    </Stack>
  );
}
