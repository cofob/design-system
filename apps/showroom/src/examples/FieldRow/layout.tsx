import { Checkbox, FieldLayout, FieldRow, TextField } from "@cofob/design-system-react";

export function FieldRowLayoutExample() {
  return (
    <FieldLayout>
      <TextField label="Folder" defaultValue="Photos" />
      <FieldRow label="Position">
        <TextField aria-label="Position X" defaultValue="0" />
        <TextField aria-label="Position Y" defaultValue="1.5" />
        <TextField aria-label="Position Z" defaultValue="4" />
      </FieldRow>
      <FieldRow label="Access">
        <Checkbox label="Read" defaultChecked />
        <Checkbox label="Write" />
      </FieldRow>
    </FieldLayout>
  );
}
