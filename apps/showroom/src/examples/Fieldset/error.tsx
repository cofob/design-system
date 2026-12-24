import { Fieldset, TextField } from "@cofob/design-system-react";

export function FieldsetErrorExample() {
  return (
    <Fieldset label="Contact" name="contact" error="Enter an email address or a phone number.">
      <TextField label="Work email" name="work-email" type="email" />
      <TextField label="Phone" name="phone" type="tel" />
    </Fieldset>
  );
}
