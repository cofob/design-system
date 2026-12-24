import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorLinksExample() {
  return (
    <RichTextEditor
      id="contacts"
      name="contacts"
      label="Contacts"
      defaultValue="[Chat](irc://irc.example.com/help)"
      linkProtocols={["https", "irc"]}
    />
  );
}
