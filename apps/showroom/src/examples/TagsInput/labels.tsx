import { TagsInput } from "@cofob/design-system-react";

export function TagsInputLabelsExample() {
  return (
    <TagsInput
      containerClassName="book-genres"
      lang="de"
      label="Genres"
      max={3}
      defaultValue={["Krimi"]}
      labels={{
        remove: (label) => `${label} entfernen`,
        added: (label) => `${label} hinzugefügt`,
        removed: (label) => `${label} entfernt`,
        duplicate: (label) => `${label} ist schon vorhanden`,
        max: (max) => `Höchstens ${max}.`,
      }}
    />
  );
}
