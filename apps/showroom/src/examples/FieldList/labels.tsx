import { FieldList, TextField } from "@cofob/design-system-react";

export function FieldListLabelsExample() {
  return (
    <FieldList
      label="Telefonnummern"
      addLabel="Nummer hinzufügen"
      labels={{
        item: (position) => `Nummer ${position}`,
        remove: (label) => `${label} entfernen`,
        removed: (label) => `${label} entfernt`,
      }}
      defaultValue={[{ id: 1, phone: "+49 30 123456" }]}
      createItem={() => ({ id: Date.now(), phone: "" })}
    >
      {({ phone }) => <TextField label="Telefon" type="tel" defaultValue={phone} />}
    </FieldList>
  );
}
