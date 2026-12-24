import { TextField } from "@cofob/design-system-react";

export function TextFieldErrorExample() {
  return (
    <TextField label="Website" name="website" type="url" defaultValue="example" error="Enter a full URL." />
  );
}
