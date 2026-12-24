import { CheckboxGroup } from "@cofob/design-system-react";

const days = [
  { value: "mon", label: "Mon" },
  { value: "wed", label: "Wed" },
  { value: "fri", label: "Fri" },
];

export function CheckboxGroupHorizontalExample() {
  return <CheckboxGroup name="days" label="Days" orientation="horizontal" options={days} />;
}
