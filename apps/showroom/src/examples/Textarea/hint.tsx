import { Textarea } from "@cofob/design-system-react";

export function TextareaHintExample() {
  return (
    <Textarea
      label="Release notes"
      name="notes"
      rows={6}
      hint="Markdown is supported."
      defaultValue="Fixes keyboard focus in the menu."
    />
  );
}
