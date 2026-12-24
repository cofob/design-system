import { TextField } from "@cofob/design-system-react";
import { Wallet } from "lucide-react";

export function TextFieldAffixesExample() {
  return (
    <TextField
      label="Price"
      name="price"
      inputMode="decimal"
      leading={<Wallet aria-hidden="true" />}
      trailing="EUR"
    />
  );
}
