import { TextField } from "@cofob/design-system-react";

export function TextFieldHintExample() {
  return (
    <TextField
      label="Email"
      name="email"
      type="email"
      autoComplete="email"
      hint="We only use this for replies."
      required
    />
  );
}
