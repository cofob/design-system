import { Combobox } from "@cofob/design-system-react";

const channels = [
  { value: "email", label: "Email" },
  { value: "push", label: "Push" },
  { value: "slack", label: "Slack" },
  { value: "sms", label: "SMS" },
];

export function ComboboxMultipleExample() {
  return (
    <Combobox label="Channels" name="channels" options={channels} defaultValue={["email", "push"]} multiple />
  );
}
