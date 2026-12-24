import { TextField } from "@cofob/design-system-react";

export function TextFieldCounterExample() {
  return (
    <TextField
      label="Title"
      name="title"
      maxLength={60}
      showCount
      countLabel="Title characters left"
      hint="Shown in search results."
    />
  );
}
