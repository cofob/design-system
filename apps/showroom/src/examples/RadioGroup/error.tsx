import { RadioGroup } from "@cofob/design-system-react";

const contacts = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
];

export function RadioGroupErrorExample() {
  return (
    <RadioGroup name="contact" label="Contact method" error="Choose a contact method." options={contacts} />
  );
}
