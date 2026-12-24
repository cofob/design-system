import { useState } from "react";
import { CodeBlock, Stack } from "@cofob/design-system-react";
import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

const plan = `## Release plan

- [x] Write the **notes**
- [ ] Publish the package

See the [guide](https://example.com/guide).`;

export function RichTextEditorMarkdownExample() {
  const [value, setValue] = useState(plan);

  return (
    <Stack>
      <RichTextEditor id="plan" name="plan" label="Plan" value={value} onValueChange={setValue} />
      <CodeBlock language="markdown" copyable={false} code={value} />
    </Stack>
  );
}
