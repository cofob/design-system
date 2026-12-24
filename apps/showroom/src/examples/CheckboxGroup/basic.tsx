import { CheckboxGroup } from "@cofob/design-system-react";

const channels = [
  { value: "email", label: "Email" },
  { value: "push", label: "Push" },
  { value: "sms", label: "SMS" },
];

export function CheckboxGroupExample() {
  return <CheckboxGroup name="channels" label="Notifications" options={channels} defaultValue={["email"]} />;
}
