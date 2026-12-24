import { Combobox } from "@cofob/design-system-react";

const frameworks = [
  { value: "astro", label: "Astro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
];

export function ComboboxExample() {
  return <Combobox label="Framework" placeholder="Search frameworks" options={frameworks} />;
}
