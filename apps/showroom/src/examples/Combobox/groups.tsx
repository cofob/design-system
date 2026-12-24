import { Combobox } from "@cofob/design-system-react";

const offices = [
  { value: "tallinn", label: "Tallinn", group: "Europe" },
  { value: "berlin", label: "Berlin", group: "Europe" },
  { value: "tokyo", label: "Tokyo", group: "Asia" },
  { value: "seoul", label: "Seoul", group: "Asia" },
];

export function ComboboxGroupsExample() {
  return <Combobox label="Office" options={offices} />;
}
