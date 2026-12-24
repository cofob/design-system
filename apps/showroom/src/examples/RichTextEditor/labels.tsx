import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

const labels = {
  toolbar: "Formatierung",
  bold: "Fett",
  italic: "Kursiv",
  link: "Link",
  apply: "Anwenden",
  remove: "Entfernen",
  open: "Öffnen",
  invalidUrl: "Gib eine gültige URL ein.",
  help: "Drücke Escape und dann Tab, um den Editor zu verlassen.",
};

export function RichTextEditorLabelsExample() {
  return (
    <RichTextEditor
      id="nachricht"
      name="nachricht"
      label="Nachricht"
      lang="de"
      formats={["bold", "italic", "link"]}
      labels={labels}
    />
  );
}
