import { useRef } from "react";
import type { RichTextEditorController } from "@cofob/design-system-editor";
import { Button, Inline, Stack } from "@cofob/design-system-react";
import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorCommandsExample() {
  const editor = useRef<RichTextEditorController>(null);

  const insertTemplate = () => {
    editor.current?.insert("## Steps\n\nOpen the page.\n\n## Result\n\nThe page is empty.");
    editor.current?.focus("end");
  };
  const clear = () => {
    editor.current?.setValue("");
    editor.current?.focus();
  };

  return (
    <Stack>
      <RichTextEditor
        id="issue"
        name="issue"
        label="Issue"
        onReady={(controller) => {
          editor.current = controller;
        }}
      />
      <Inline>
        <Button variant="secondary" onClick={insertTemplate}>
          Insert template
        </Button>
        <Button variant="secondary" onClick={clear}>
          Clear
        </Button>
      </Inline>
    </Stack>
  );
}
