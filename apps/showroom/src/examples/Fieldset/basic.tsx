import { Fieldset, TextField } from "@cofob/design-system-react";

export function FieldsetExample() {
  return (
    <Fieldset label="Address" description="We send the invoice to this address.">
      <TextField label="Street" name="street" autoComplete="street-address" />
      <TextField label="City" name="city" autoComplete="address-level2" />
    </Fieldset>
  );
}
