import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

const terms = `Read the **terms** before you start.

| Plan | Storage |
| --- | --- |
| Basic | 5 GB |
| Team | 50 GB |`;

export function RichTextEditorReadOnlyExample() {
  return <RichTextEditor id="terms" name="terms" label="Terms" defaultValue={terms} readOnly />;
}
