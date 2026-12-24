import { useRef, useState } from "react";
import type { RichTextEditorController } from "@cofob/design-system-editor";
import { CodeBlock, Stack } from "@cofob/design-system-react";
import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorHtmlExample() {
  const editor = useRef<RichTextEditorController>(null);
  const [html, setHtml] = useState("");

  return (
    <Stack>
      <RichTextEditor
        id="answer"
        name="answer"
        label="Answer"
        defaultValue="Use the **latest** version."
        onReady={(controller) => {
          editor.current = controller;
          setHtml(controller.getHTML());
        }}
        onValueChange={() => setHtml(editor.current?.getHTML() ?? "")}
      />
      <CodeBlock language="html" copyable={false} code={html} />
    </Stack>
  );
}
