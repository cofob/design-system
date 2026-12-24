import { CheckboxGroup, Stack } from "@cofob/design-system-react";

const formats = [
  { value: "csv", label: "CSV" },
  { value: "json", label: "JSON" },
];
const addons = [
  { value: "backup", label: "Backups" },
  { value: "support", label: "Support", disabled: true },
];

export function CheckboxGroupDisabledExample() {
  return (
    <Stack>
      <CheckboxGroup name="formats" label="Export" options={formats} defaultValue={["csv"]} disabled />
      <CheckboxGroup name="addons" label="Add-ons" options={addons} />
    </Stack>
  );
}
